/**
 * Git lesen mit echtem `git` für einen Agenten (git/08): dieselbe Datei im Datenordner nicht verfolgt, geändert,
 * vorgemerkt, umbenannt, in einem Commit und in einem Stash fehlt in jeder Antwort; die daneben steht darin.
 */
import { mkdir, writeFile } from 'node:fs/promises'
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
  const rule = createDataFolder({ places: realPlaces, platform: pathPlatform, personalFiles: [], folder, sandboxes })
  const readings = gitReadings({ cli, files: { ...nodeGitFiles, dataFolder: rule }, platform: pathPlatform })
  await git('config', 'user.name', 'Ada (Probe)')
  await git('config', 'user.email', 'ada@example.invalid')
  await mkdir(folder)
  const write = async (secret: string, open = secret) => {
    await writeFile(join(repo, FILE), `GEHEIM ${secret}\n`)
    await writeFile(join(repo, 'offen.txt'), `offen ${open}\n`)
  }
  const as = (kind: PathCaller['kind']) => readings.reading(environment, { kind } as PathCaller)
  return { repo, git, write, agent: as('external'), owner: as('owner') }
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
