/**
 * Worktrees und Prüfung mit echtem `git` für einen Agenten (git/12): Eine Datei an einem Ort, der im Hauptordner Minimaps
 * Datenordner ist, fehlt committet, geändert, neu und umbenannt in jeder Antwort zum Worktree; die daneben steht darin.
 */
import { CREDENTIAL_FILES } from '@src/shared/credential-files'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { realPlaces } from '@src/main/adapters/node-files/real-places'
import { pathPlatform } from '@src/main/adapters/platform'
import { createDataFolder } from '@src/main/data-folder'
import type { PathCaller } from '@src/main/ports/data-folder'
import { absolutePath } from '@src/shared/brands'
import { worktreeReadings } from '@tests/support/git-operations'
import { realGitRepo } from './real-git'

const DATA = 'daten'
const FILE = `${DATA}/schlüssel.txt`
const outside = { ok: false, reason: 'outside-scope' }

async function repository() {
  const { repo, cli, git } = await realGitRepo()
  const environment = absolutePath(repo)
  const folder = join(repo, DATA)
  const sandboxes = join(folder, 'Sandboxes')
  const rule = createDataFolder({
    credentialFiles: () => CREDENTIAL_FILES,
    places: realPlaces,
    platform: pathPlatform,
    personalFiles: [],
    folder,
    sandboxes
  })
  const files = { ...nodeGitFiles, dataFolder: rule }
  const { worktreeReading } = worktreeReadings({ cli, files, platform: pathPlatform })
  await git('config', 'user.name', 'Ada')
  await git('config', 'user.email', 'ada@example.invalid')
  const write = async (root: string, text: string) => {
    await mkdir(join(root, DATA), { recursive: true })
    await writeFile(join(root, FILE), `GEHEIM ${text}\n`.repeat(3))
    await writeFile(join(root, 'offen.txt'), `offen ${text}\n`)
  }
  await write(repo, 'eins')
  await git('add', '.')
  await git('commit', '-qm', 'Erster')
  const tree = `${repo}.wt`
  await git('worktree', 'add', '-q', '-b', 'neben', tree)
  const [{ path }] = (await listed(git)).filter((one) => one.path.endsWith('.wt')) as [{ path: string }]
  const as = (kind: PathCaller['kind']) => worktreeReading(environment, { kind } as PathCaller)
  return { repo, tree: path, git, write, agent: as('external'), owner: as('owner') }
}

async function listed(git: (...args: string[]) => Promise<string>) {
  const text = await git('worktree', 'list', '--porcelain')
  return text.split('\n').flatMap((line) => (line.startsWith('worktree ') ? [{ path: line.slice(9) }] : []))
}

/** Kein Wort aus dem Datenordner. */
function expectDense(answer: unknown): void {
  const said = JSON.stringify(answer)
  for (const mark of ['GEHEIM', 'schl', DATA]) expect(said).not.toContain(mark)
}

it('ein Agent bekommt die Datei in keinem Zustand, der Besitzer wie vorher', { timeout: 60_000 }, async () => {
  const { tree, git, write, agent, owner } = await repository()
  await write(tree, 'zwei')
  await git('-C', tree, 'commit', '-qam', 'Zweiter')
  const hash = (await git('-C', tree, 'rev-parse', 'HEAD')).trim()
  await write(tree, 'drei')
  await writeFile(join(tree, `${FILE}.neu`), 'GEHEIM neu\n')
  await writeFile(join(tree, 'neu.txt'), 'neu\n')

  const details = await agent.details(tree)
  expectDense(details)
  expect(details).toMatchObject({
    ...{ ok: true, fileCount: 1, files: [{ path: 'offen.txt' }], commits: [{ hash }] },
    uncommitted: [{ path: 'offen.txt' }, { path: 'neu.txt' }]
  })
  expect(await owner.details(tree)).toMatchObject({ fileCount: 2 })
  const content = await agent.commit(tree, hash)
  expectDense(content)
  expect(content).toMatchObject({ ok: true, fileCount: 1, files: [{ path: 'offen.txt' }] })
  expect(await owner.commit(tree, hash)).toMatchObject({ fileCount: 2 })
  const preview = await agent.cleanUpPreview(tree)
  expectDense(preview)
  expect(preview).toMatchObject({ ok: true, untracked: ['neu.txt'] })

  for (const comparison of [{ kind: 'branch' }, { kind: 'uncommitted' }, { kind: 'commit', hash }] as const) {
    expect(await agent.diff({ worktree: tree, comparison, path: FILE }), comparison.kind).toEqual(outside)
    expect(await agent.diff({ worktree: tree, comparison, path: DATA }), comparison.kind).toMatchObject({ ok: false })
    expect(await agent.diff({ worktree: tree, comparison, path: 'offen.txt' })).toMatchObject({ ok: true })
    expect(await owner.diff({ worktree: tree, comparison, path: FILE })).toMatchObject({
      patch: expect.stringContaining('GEHEIM')
    })
  }
  for (const source of ['committed', 'open'] as const) {
    expect(await agent.reviewDiff({ path: tree, file: FILE, source })).toEqual(outside)
    expect(await agent.reviewText({ path: tree, file: FILE, source })).toEqual(outside)
    expect(await agent.reviewDiff({ path: tree, file: 'offen.txt', source })).toHaveProperty('hunks.0')
    expect(await agent.reviewText({ path: tree, file: 'offen.txt', source })).toEqual({ text: 'offen drei\n' })
    expect(await owner.reviewText({ path: tree, file: FILE, source })).toHaveProperty('text')
  }
})

it('eine Umbenennung aus dem Datenordner nennt ihren alten Namen nirgends', { timeout: 60_000 }, async () => {
  const { tree, git, agent, owner } = await repository()
  await git('-C', tree, 'mv', FILE, 'jetzt.txt')
  const staged = { worktree: tree, comparison: { kind: 'uncommitted' }, path: 'jetzt.txt' } as const
  expect(await owner.diff(staged)).toMatchObject({ ok: true, from: FILE })
  expect(await agent.diff(staged)).toEqual({ ok: false, reason: 'unlisted' })
  expect(await agent.reviewText({ path: tree, file: 'jetzt.txt', source: 'open' })).toEqual({ reason: 'unreadable' })
  expect(await agent.details(tree)).toMatchObject({ uncommitted: [] })
  await git('-C', tree, 'commit', '-qm', 'Umbenannt')
  const hash = (await git('-C', tree, 'rev-parse', 'HEAD')).trim()
  expect(await agent.commit(tree, hash)).toMatchObject({ ok: true, files: [], fileCount: 0 })
  expect(await agent.details(tree)).toMatchObject({ files: [], fileCount: 0 })
})

it('ein fehlender Worktree steht in der Vorschau der Einträge, für den Agenten nur ein offener', async () => {
  const { repo, tree, git, agent, owner } = await repository()
  const shut = join(repo, DATA, 'versteckt')
  await git('worktree', 'add', '-q', '-b', 'zu', shut)
  await rename(tree, `${tree}.weg`)
  await rename(shut, `${shut}.weg`)
  expect(await agent.removeEntriesPreview()).toMatchObject({ ok: true, entries: [{ branch: 'neben' }] })
  expect(await owner.removeEntriesPreview()).toMatchObject({ entries: [{ branch: 'neben' }, { branch: 'zu' }] })
  expect(await agent.details(shut)).toEqual(outside)
})

it('ist die Umgebung ein Unterordner, gehört zu jeder genannten Datei des Hauptordners ihr Diff', async () => {
  const { repo, cli, git } = await realGitRepo()
  const environment = absolutePath(join(repo, 'sub'))
  await mkdir(join(repo, 'sub'))
  for (const file of ['sub/x.txt', 'sub/alt.txt', 'oben.txt']) await writeFile(join(repo, file), 'vorher\nbleibt\n')
  await git('add', '.')
  await git('-c', 'user.name=Ada', '-c', 'user.email=ada@example.invalid', 'commit', '-qm', 'Erster')
  for (const file of ['sub/x.txt', 'sub/neu.txt', 'oben.txt']) await writeFile(join(repo, file), 'nachher\n')
  await git('mv', 'sub/alt.txt', 'sub/jetzt.txt')
  const { worktreeReading } = worktreeReadings({ cli, files: nodeGitFiles, platform: pathPlatform })
  for (const [kind, names] of [
    ['external', ['sub/jetzt.txt', 'sub/neu.txt', 'sub/x.txt']],
    ['owner', ['oben.txt', 'sub/jetzt.txt', 'sub/neu.txt', 'sub/x.txt']]
  ] as const) {
    const reading = worktreeReading(environment, { kind } as PathCaller)
    const diff = (path: string) => reading.diff({ worktree: null, comparison: { kind: 'uncommitted' }, path })
    const details = await reading.details(null)
    const listed = details.ok ? (details.uncommitted ?? []).map(({ path }) => path) : []
    expect(listed.toSorted(), kind).toEqual(names)
    for (const path of ['sub/x.txt', 'sub/neu.txt'])
      expect(await diff(path), `${kind} ${path}`).toMatchObject({
        ok: true,
        patch: expect.stringContaining('+nachher')
      })
    expect(await diff('sub/jetzt.txt')).toMatchObject({
      change: 'renamed',
      patch: expect.stringContaining('rename from')
    })
    expect(await diff('x.txt')).toMatchObject({ ok: false })
    expect(await diff('oben.txt')).toMatchObject(kind === 'owner' ? { ok: true } : outside)
  }
})
