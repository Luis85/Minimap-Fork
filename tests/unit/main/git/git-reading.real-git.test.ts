/**
 * Git lesen mit echtem `git` für einen Agenten (git/08): dieselbe Datei im Datenordner nicht verfolgt, geändert,
 * vorgemerkt, umbenannt, in einem Commit und in einem Stash fehlt in jeder Antwort; die daneben steht darin.
 */
import { CREDENTIAL_FILES } from '@src/shared/credential-files'
import { mkdir, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { realPlaces } from '@src/main/adapters/node-files/real-places'
import { pathPlatform } from '@src/main/adapters/platform'
import { createDataFolder } from '@src/main/data-folder'
import type { PathCaller } from '@src/main/ports/data-folder'
import { absolutePath } from '@src/shared/brands'
import { gitReadings } from '@tests/support/git-operations'
import { realGitRepo } from './real-git'

const DATA = 'daten (x)'
const FILE = `${DATA}/schlüssel.txt`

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
  const readings = gitReadings({ cli, files: { ...nodeGitFiles, dataFolder: rule }, platform: pathPlatform })
  await git('config', 'user.name', 'Ada (Probe)')
  await git('config', 'user.email', 'ada@example.invalid')
  await mkdir(folder)
  const write = async (secret: string, open = secret) => {
    await writeFile(join(repo, FILE), `GEHEIM ${secret}\n`)
    await writeFile(join(repo, 'offen.txt'), `offen ${open}\n`)
  }
  const as = (kind: PathCaller['kind'], place: string = environment) =>
    readings.reading(absolutePath(place), { kind } as PathCaller)
  return { repo, git, write, as, agent: as('external'), owner: as('owner') }
}

/** Kein Wort aus dem Datenordner, aber eine wirkliche Antwort. */
function expectDense(answer: unknown): void {
  expect(answer).toMatchObject({ ok: true })
  const said = JSON.stringify(answer)
  for (const mark of ['GEHEIM', 'schl', DATA]) expect(said).not.toContain(mark)
}

it('ein Agent bekommt die Datei in keinem Zustand, der Besitzer wie vorher', { timeout: 60_000 }, async () => {
  const { git, write, agent, owner } = await repository()
  await write('eins')
  expectDense(await agent.workingState())
  await git('add', '.')
  const staged = await agent.workingState()
  expectDense(staged)
  expect(staged).toMatchObject({ changes: [{ path: 'offen.txt', staging: 'staged' }] })
  await git('commit', '-qm', 'Erster')
  const first = (await git('rev-parse', 'HEAD')).trim()
  await write('zwei')
  for (const kind of ['staged', 'unstaged'] as const) {
    if (kind === 'staged') await git('add', '.')
    else await write('drei')
    expect(await agent.diff({ kind, path: FILE, from: null })).toEqual({ ok: false, reason: 'outside-scope' })
    expect(await agent.diff({ kind, path: DATA, from: null })).toEqual({ ok: false, reason: 'outside-scope' })
    expect(await agent.diff({ kind, path: '.', from: null })).toMatchObject({ ok: false })
    expectDense(await agent.diff({ kind, path: 'offen.txt', from: null }))
    expect(await owner.diff({ kind, path: FILE, from: null })).toMatchObject({
      patch: expect.stringContaining('GEHEIM')
    })
  }
  await git('commit', '-qam', 'Zweiter')
  const second = (await git('rev-parse', 'HEAD')).trim()
  expect(await owner.commit(second)).toMatchObject({ fileCount: 2 })
  expect(await agent.commit(second)).toMatchObject({ ok: true, fileCount: 1, files: [{ path: 'offen.txt' }] })
  expectDense(await agent.compare({ base: first, tip: second }))
  expect(await agent.compare({ base: first, tip: second, path: FILE })).toEqual({ ok: false, reason: 'outside-scope' })
  await write('vier')
  await git('stash', 'push', '-u')
  const stashes = await agent.stashes()
  if (!stashes.ok) throw new Error(stashes.reason)
  const [stash] = stashes.stashes
  expectDense(await agent.stashFiles(stash!))
  const inStash = { kind: 'stash', index: 0, hash: stash!.hash, path: FILE, from: null } as const
  expect(await agent.diff(inStash)).toEqual({ ok: false, reason: 'outside-scope' })
  expectDense(await agent.inspect({ kind: 'tree', hash: second }))
  for (const query of [
    { kind: 'file', hash: first, path: FILE },
    { kind: 'blame', hash: first, path: FILE },
    { kind: 'index', path: FILE },
    { kind: 'working', path: FILE }
  ] as const) {
    expect(await agent.inspect(query), query.kind).toEqual({ ok: false, reason: 'outside-scope' })
    expect(await owner.inspect(query), query.kind).toMatchObject({ text: expect.stringContaining('GEHEIM') })
  }
})

it('eine Umbenennung aus dem Datenordner nennt ihren alten Namen nirgends', { timeout: 60_000 }, async () => {
  const { git, write, agent } = await repository()
  await write('eins\nzwei\ndrei\nvier')
  await git('add', '.')
  await git('commit', '-qm', 'Erster')
  await git('mv', FILE, 'neu.txt')
  expect(await agent.workingState()).toMatchObject({ ok: true, changes: [] })
  expect(await agent.diff({ kind: 'staged', path: 'neu.txt', from: null })).toEqual({
    ok: false,
    reason: 'outside-scope'
  })
  await git('commit', '-qm', 'Umbenannt')
  const hash = (await git('rev-parse', 'HEAD')).trim()
  expect(await agent.commit(hash)).toMatchObject({ ok: true, files: [], fileCount: 0 })
  // `blame` schreibt den alten Namen vor jede Zeile.
  expect(await agent.inspect({ kind: 'blame', hash, path: 'neu.txt' })).toEqual({ ok: false, reason: 'outside-scope' })
  expect(await agent.inspect({ kind: 'blame', hash, path: 'offen.txt' })).toMatchObject({ ok: true })
})

it(
  'Konfliktstufen kommen nur zu der einen Datei, auch mit Umlaut und nicht zu einem Ordner',
  { timeout: 60_000 },
  async () => {
    const { repo, git, agent } = await repository()
    const path = 'ordner/größe.txt'
    await mkdir(join(repo, 'ordner'))
    const commit = async (text: string) => {
      await writeFile(join(repo, path), `${text}\n`)
      await git('add', '.')
      await git('commit', '-qm', text)
    }
    await commit('Basis')
    await git('switch', '-qc', 'anders')
    await commit('Anders')
    await git('switch', '-q', 'main')
    await commit('Haupt')
    await git('config', 'merge.conflictStyle', 'merge')
    await git('merge', 'anders').catch(() => undefined)
    const stages = await agent.inspect({ kind: 'unmerged', path })
    expect(stages.ok && stages.text.trim().split('\n')).toHaveLength(3)
    expect(await agent.inspect({ kind: 'unmerged', path: 'ordner' })).toMatchObject({ ok: true, text: '' })
  }
)

it('ein Worktree bei getrenntem Git-Ordner oder nacktem Repository bleibt zu', { timeout: 60_000 }, async () => {
  const { repo, git, write, as, agent } = await repository()
  await write('eins')
  await git('add', '.')
  await git('commit', '-qm', 'Erster')
  const hash = (await git('rev-parse', 'HEAD')).trim()
  await git('init', '-q', '--separate-git-dir', '../getrennt.git')
  await git('worktree', 'add', '-q', '../wt')
  await git('clone', '-q', '--bare', '../getrennt.git', '../nackt.git')
  await git('--git-dir=../nackt.git', 'worktree', 'add', '-q', '../wt-nackt', 'main')
  const file = { kind: 'file', hash, path: FILE } as const
  for (const worktree of [`${repo}/../wt`, `${repo}/../wt-nackt`]) {
    const place = join(worktree)
    for (const answer of [
      as('external', place).commit(hash),
      as('external', place).inspect(file),
      as('external', place).inspect({ kind: 'working', path: FILE })
    ])
      expect(await answer).toEqual({ ok: false, reason: 'outside-scope' })
    expect(await as('owner', place).inspect(file)).toMatchObject({ text: expect.stringContaining('GEHEIM') })
  }
  expectDense(await agent.commit(hash))
})

it('ein Teilbaum oder eine Datei statt eines Commits gibt nichts her', { timeout: 60_000 }, async () => {
  const { git, write, agent } = await repository()
  await write('eins')
  await git('add', '.')
  await git('commit', '-qm', 'Erster')
  await write('zwei')
  await git('add', '.')
  await git('commit', '-qm', 'Zweiter')
  const idOf = async (name: string) => (await git('rev-parse', name)).trim()
  const [first, second, before, tree, blob] = [
    ...[await idOf('HEAD~1'), await idOf('HEAD'), await idOf(`HEAD~1:${DATA}`), await idOf(`HEAD:${DATA}`)],
    await idOf(`HEAD:${FILE}`)
  ] as [string, string, string, string, string]
  await git('tag', 'teilbaum', tree)
  const path = 'schlüssel.txt'
  for (const hash of [tree, blob]) {
    for (const answer of [
      agent.inspect({ kind: 'tree', hash }),
      agent.inspect({ kind: 'file', hash, path }),
      agent.inspect({ kind: 'blame', hash, path }),
      agent.compare({ base: before, tip: hash }),
      agent.compare({ base: before, tip: hash, path }),
      agent.compare({ base: first, tip: hash }),
      agent.compare({ base: before.slice(0, 12), tip: 'refs/tags/teilbaum', path }),
      agent.commit(hash),
      agent.diff({ kind: 'commit', hash, path, from: null }),
      agent.stashFiles({ hash, untracked: null }),
      agent.stashFiles({ hash: second, untracked: hash })
    ])
      expect(await answer).toMatchObject({ ok: false })
  }
  expect(await agent.inspect({ kind: 'file', hash: second, path: 'offen.txt' })).toMatchObject({ text: 'offen zwei\n' })
  expect(await agent.compare({ base: first, tip: second, path: 'offen.txt' })).toMatchObject({ ok: true })
})

it('Klammern im Autor oder im früheren Namen täuschen die Herkunft nicht', { timeout: 60_000 }, async () => {
  const { repo, git, as } = await repository()
  await mkdir(join(repo, 'app'))
  await writeFile(join(repo, 'app/a.txt'), 'eins\n')
  await writeFile(join(repo, '(x) (Ada größe.txt'), 'zwei\ndrei\nvier\n')
  await git('add', '.')
  await git('commit', '-qm', 'Erster')
  await git('mv', '(x) (Ada größe.txt', 'app/b.txt')
  await git('commit', '-qm', 'Umbenannt')
  const hash = (await git('rev-parse', 'HEAD')).trim()
  const app = as('external', join(repo, 'app'))
  expect(await app.inspect({ kind: 'blame', hash, path: 'app/a.txt' })).toMatchObject({
    ok: true,
    text: expect.stringContaining('Ada (Probe)')
  })
  expect(await app.inspect({ kind: 'blame', hash, path: 'app/b.txt' })).toEqual({ ok: false, reason: 'outside-scope' })
})

it(
  'als neu gibt git.diff einem Agenten nur, was `git status` neu nennt, und nie etwas aus dem Git-Ordner',
  { timeout: 60_000 },
  async () => {
    const { repo, git, agent, owner } = await repository()
    const put = (name: string, text: string) => writeFile(join(repo, name), text)
    await put('.gitignore', '.env\n')
    await put('alt.txt', 'unverändert\n')
    await git('add', '.')
    await git('commit', '-qm', 'Erster')
    await git('remote', 'add', 'origin', 'https://ada:GEHEIM@example.invalid/x.git')
    await put('.env', 'TOKEN=GEHEIM\n')
    await mkdir(join(repo, 'neu', 'tief'), { recursive: true })
    await put('neu/tief/a.txt', 'neu\n')
    await symlink('.git', join(repo, 'verweis'))
    await symlink('.git/config', join(repo, 'datei'))
    const untracked = (path: string) => agent.diff({ kind: 'untracked', path, from: null })
    expect(await untracked('neu/tief/a.txt')).toMatchObject({ ok: true, patch: expect.stringContaining('neu') })
    const none = { ok: false, reason: 'unknown' }
    for (const path of ['.git/config', '.git/logs/HEAD'])
      expect(await untracked(path), path).toEqual({ ok: false, reason: 'outside-scope' })
    // Zugangsdaten nennt der Grund, auch in einer Datei, die Git ignoriert (agenten-zugriff/73).
    expect(await untracked('.env')).toEqual({ ok: false, reason: 'credential-file' })
    expect(await agent.inspect({ kind: 'working', path: '.env' })).toEqual({ ok: false, reason: 'credential-file' })
    expect(await owner.inspect({ kind: 'working', path: '.env' })).toMatchObject({ text: 'TOKEN=GEHEIM\n' })
    for (const path of ['alt.txt', 'neu', 'verweis/config', 'datei', 'fehlt'])
      expect(await untracked(path), path).toEqual(none)
    for (const path of ['verweis/config', 'verweis/logs/HEAD', 'datei'])
      expect(await agent.inspect({ kind: 'working', path }), path).toEqual(none)
    // Der Besitzer liest wie bisher, was in seinem Ordner liegt.
    expect(await owner.diff({ kind: 'untracked', path: 'alt.txt', from: null })).toMatchObject({ ok: true })
  }
)

it('ein getrennter Git-Ordner im Arbeitsordner bleibt zu, neu und vorgemerkt', { timeout: 60_000 }, async () => {
  const { repo, git, agent, owner } = await repository()
  await writeFile(join(repo, 'a.txt'), 'neu\n')
  await git('init', '-q', '--separate-git-dir', 'sep')
  await git('remote', 'add', 'origin', 'https://ada:GEHEIM@example.invalid/x.git')
  const path = 'sep/config'
  const refused = { ok: false, reason: 'outside-scope' }
  expect(await owner.inspect({ kind: 'working', path })).toMatchObject({ text: expect.stringContaining('GEHEIM') })
  expect(await agent.inspect({ kind: 'working', path })).toEqual(refused)
  expect(await agent.workingState()).toMatchObject({ ok: true, changes: [{ path: 'a.txt' }] })
  expect(await agent.diff({ kind: 'untracked', path, from: null })).toEqual(refused)
  await git('add', path)
  expect(await owner.diff({ kind: 'staged', path, from: null })).toMatchObject({
    patch: expect.stringContaining('GEHEIM')
  })
  expect(await agent.diff({ kind: 'staged', path, from: null })).toEqual(refused)
  expect(await agent.workingState()).toMatchObject({ ok: true, changes: [{ path: 'a.txt' }] })
})
