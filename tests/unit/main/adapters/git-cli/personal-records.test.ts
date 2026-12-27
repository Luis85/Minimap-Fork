import { execFile } from 'node:child_process'
import { chmod, lstat, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { gitEnvironment, spawnGit } from '@src/main/adapters/platform/git-launch'
import { createPersonalGit } from '@src/main/adapters/git-cli/personal'
import type { HostPlatform } from '@src/main/ports/host-platform'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import type { PrResult } from '@src/shared/pull-requests'

const exec = promisify(execFile)
const user = 'Luisa'
const branch = 'workspaces/' + user
const records = '.minimap/pull-requests/'
const accepted = { value: true } as const
const rejected = { reason: 'conflict' } as const
const unavailable = { reason: 'unavailable' } as const
let folder: string
let root: AbsolutePath

function git(...args: string[]) {
  return exec('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', ...args], { cwd: root })
}
const runGit: HostPlatform['runGit'] = (args, { cwd, timeoutMs }) =>
  spawnGit('git', args, { cwd, timeoutMs, env: gitEnvironment(process.env) })
function personal(runner = runGit) {
  return createPersonalGit({ runGit: runner }, async () => user)
}
async function record(name: string, text: string) {
  const path = join(root, records, name)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, text)
  await git('add', '--', records + name)
}
async function snapshot() {
  const worktrees = await git('worktree', 'list', '--porcelain', '-z')
  const refs = await git('show-ref')
  return { worktrees: worktrees.stdout, refs: refs.stdout }
}
async function remains(before: Awaited<ReturnType<typeof snapshot>>) {
  expect(await snapshot()).toEqual(before)
  await expect(lstat(root + '.worktrees')).rejects.toHaveProperty('code', 'ENOENT')
}
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-personal-records-')))
  root = absolutePath(join(folder, 'repo'))
  await mkdir(root)
  await git('init', '-b', 'main')
  await git('commit', '--allow-empty', '-m', 'Anfang')
})
afterEach(() => rm(folder, { force: true, recursive: true }))

it('reicht die Ablehnung der künftigen Akte vor Branch und Worktree durch (M2-88)', async () => {
  await record('zwei Wörter.md', 'wäre ausgecheckt\n')
  await record('unterordner/egal.md', 'gehört nicht zur direkten Aktenliste')
  await record('sonst.txt', 'gehört auch nicht dazu')
  await git('commit', '-m', 'Akten')
  await record('zwei Wörter.md', 'nur im Index und in der Arbeitskopie')
  const before = await snapshot()
  const checkRecord = vi.fn(() => rejected)
  expect(await personal().checkout(root, user, undefined, { checkRecord })).toBe(rejected)
  expect(checkRecord).toHaveBeenCalledExactlyOnceWith('zwei Wörter.md', 'wäre ausgecheckt\n')
  await remains(before)
})

it('liest den persönlichen Branch-Tip vor main und ohne Wechsel des Ordners (M2-88)', async () => {
  await git('switch', '-c', branch)
  await record('eins.md', 'persönlich')
  await git('commit', '-m', 'Persönliche Akte')
  await git('switch', 'main')
  await record('eins.md', 'main')
  await git('commit', '-m', 'Andere Akte')
  const before = await snapshot()
  const checkRecord = vi.fn(() => rejected)
  expect(await personal().checkout(root, user, undefined, { checkRecord })).toBe(rejected)
  expect(checkRecord).toHaveBeenCalledExactlyOnceWith('eins.md', 'persönlich')
  await remains(before)
})

it('reicht die ursprüngliche Schadenmeldung einschließlich der Akte durch (M2-88)', async () => {
  await record('kaputt.md', 'beschädigt')
  await git('commit', '-m', 'Akte')
  const before = await snapshot()
  const damage = { reason: 'damaged', damage: { file: 'kaputt.md', kind: 'syntax' } } as const
  const checkRecord = vi.fn<(_name: string, _text: string) => PrResult<true>>(() => damage)
  expect(await personal().checkout(root, user, undefined, { checkRecord })).toBe(damage)
  await remains(before)
})

it('prüft alle direkten Akten und lässt einen schon vorhandenen Worktree unverändert zu (M2-88)', async () => {
  await record('eins.md', 'erste')
  await record('zwei.md', 'zweite')
  await git('commit', '-m', 'Akten')
  const checkRecord = vi.fn(() => accepted)
  const permitted = vi.fn(async () => accepted)
  const created = await personal().checkout(root, user, permitted, { checkRecord })
  expect(created).toHaveProperty('value')
  expect(checkRecord.mock.calls).toEqual([
    ['eins.md', 'erste'],
    ['zwei.md', 'zweite']
  ])
  expect(permitted).toHaveBeenCalledTimes(2)
  const older = vi.fn(() => rejected)
  expect(await personal().checkout(root, user, permitted, { checkRecord: older })).toEqual(created)
  expect(older).not.toHaveBeenCalled()
  expect(permitted).toHaveBeenCalledTimes(3)
})

it.each(['.minimap', '.minimap/pull-requests', records + 'akte.md'])(
  'folgt keiner im Commit gespeicherten Verknüpfung %s (M2-88)',
  async (path) => {
    const target = join(folder, 'verweistext')
    await writeFile(target, 'nicht-lesbare-quelle')
    const blob = (await git('hash-object', '-w', target)).stdout.trim()
    await git('update-index', '--add', '--cacheinfo', `120000,${blob},${path}`)
    await git('commit', '-m', 'Verknüpfung')
    const before = await snapshot()
    const checkRecord = vi.fn(() => accepted)
    expect(await personal().checkout(root, user, undefined, { checkRecord })).toEqual(unavailable)
    expect(checkRecord).not.toHaveBeenCalled()
    await remains(before)
  }
)

it('liest einen über 1 MiB großen Blob gar nicht erst (M2-88)', async () => {
  await record('gross.md', 'x'.repeat(1024 * 1024 + 1))
  await git('commit', '-m', 'Große Akte')
  const before = await snapshot()
  const runner = vi.fn(runGit)
  const checkRecord = vi.fn(() => accepted)
  expect(await personal(runner).checkout(root, user, undefined, { checkRecord })).toEqual(unavailable)
  expect(checkRecord).not.toHaveBeenCalled()
  expect(runner.mock.calls.some(([args]) => args.includes('cat-file') && args.includes('blob'))).toBe(false)
  await remains(before)
})

it.each(['lesefehler', 'kurzer Blob', 'ungültiger Blob', 'fehlende ganze NUL-Zeile'])(
  'lehnt %s vor jedem Nebeneffekt ab (M2-88)',
  async (problem) => {
    await record('eins.md', 'text')
    await record('zwei.md', 'noch ein Text')
    await git('commit', '-m', 'Akten')
    const before = await snapshot()
    const runner: HostPlatform['runGit'] = async (args, options) => {
      const reply = await runGit(args, options)
      if ('reason' in reply) return reply
      if (args.includes('cat-file') && args.includes('blob')) {
        if (problem === 'lesefehler') return { reason: 'failed' }
        if (problem === 'kurzer Blob') return { ...reply, stdout: reply.stdout.slice(0, -1) }
        if (problem === 'ungültiger Blob') return { ...reply, stdout: '\ufffdt' }
      }
      if (problem === 'fehlende ganze NUL-Zeile' && args.includes('ls-tree') && reply.stdout.includes('zwei.md'))
        return { ...reply, stdout: reply.stdout.slice(0, reply.stdout.indexOf('\0') + 1) }
      return reply
    }
    const checkRecord = vi.fn(() => accepted)
    expect(await personal(runner).checkout(root, user, undefined, { checkRecord })).toEqual(unavailable)
    expect(checkRecord).not.toHaveBeenCalled()
    await remains(before)
  }
)

it('beachtet den Entzug der Erlaubnis nach der Prüfung und vor dem Anlegen (M2-88)', async () => {
  await record('eins.md', 'text')
  await git('commit', '-m', 'Akte')
  const before = await snapshot()
  const denied = { reason: 'forbidden' } as const
  const permitted = vi.fn<() => Promise<PrResult<true>>>().mockResolvedValueOnce(accepted).mockResolvedValueOnce(denied)
  const checkRecord = vi.fn(() => accepted)
  expect(await personal().checkout(root, user, permitted, { checkRecord })).toBe(denied)
  expect(checkRecord).toHaveBeenCalledExactlyOnceWith('eins.md', 'text')
  await remains(before)
})

it.each(['main', branch])(
  'legt nichts an, wenn sich der geprüfte Start-Commit %s vor dem Anlegen ändert (M2-88)',
  async (which) => {
    await record('eins.md', 'text')
    await git('commit', '-m', 'Akte')
    if (which === branch) await git('branch', branch)
    const tree = (await git('rev-parse', 'main^{tree}')).stdout.trim()
    const next = (await git('commit-tree', tree, '-p', 'main', '-m', 'Neuer Commit')).stdout.trim()
    const permitted = vi.fn(async () => accepted)
    permitted
      .mockImplementationOnce(async () => accepted)
      .mockImplementationOnce(async () => {
        await git('update-ref', 'refs/heads/' + which, next)
        return accepted
      })
    const runner = vi.fn(runGit)
    const checkRecord = vi.fn(() => accepted)
    expect(await personal(runner).checkout(root, user, permitted, { checkRecord })).toEqual(rejected)
    expect(checkRecord).toHaveBeenCalledExactlyOnceWith('eins.md', 'text')
    expect(runner.mock.calls.some(([args]) => args.includes('worktree') && args.includes('add'))).toBe(false)
    await expect(lstat(root + '.worktrees')).rejects.toHaveProperty('code', 'ENOENT')
  }
)

it('wendet bei unlesbarer Ref-Hierarchie weder den Aktenprüfer noch worktree add an (M2-88)', async ({ skip }) => {
  skip(process.platform === 'win32' || process.getuid?.() === 0, 'braucht POSIX-Verzeichnisrechte ohne root')
  await git('branch', branch)
  const workspaces = join(root, '.git', 'refs', 'heads', 'workspaces')
  const before = await snapshot()
  const runner = vi.fn(runGit)
  const checkRecord = vi.fn(() => accepted)
  await chmod(workspaces, 0o000)
  try {
    expect(await personal(runner).checkout(root, user, undefined, { checkRecord })).toEqual(unavailable)
    expect(checkRecord).not.toHaveBeenCalled()
    expect(runner.mock.calls.some(([args]) => args.includes('worktree') && args.includes('add'))).toBe(false)
  } finally {
    await chmod(workspaces, 0o700)
  }
  await remains(before)
})

it.each(['.Minimap/pull-requests', '.minimap/Pull-Requests'])(
  'verweigert den mehrdeutigen Elternpfad %s bei core.ignoreCase (M2-88)',
  async (directory) => {
    const file = join(root, directory, 'akte.md')
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, 'fremde Verzeichnis-Schreibweise')
    await git('add', '--', directory + '/akte.md')
    await git('commit', '-m', 'Anders geschriebener Elternpfad')
    const before = await snapshot()
    const checkRecord = vi.fn(() => accepted)
    await git('config', 'core.ignoreCase', 'true')
    expect(await personal().checkout(root, user, undefined, { checkRecord })).toEqual(unavailable)
    expect(checkRecord).not.toHaveBeenCalled()
    await remains(before)
    if (process.platform === 'linux') {
      await git('config', 'core.ignoreCase', 'false')
      expect(await personal().checkout(root, user, undefined, { checkRecord })).toHaveProperty('value')
      expect(checkRecord).not.toHaveBeenCalled()
    }
  }
)
