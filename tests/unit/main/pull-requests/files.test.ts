import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { persist, scan } from '@src/main/pull-requests/files'
import { recordMemory } from '@src/main/pull-requests/record-memory'
import { absolutePath } from '@src/shared/brands'
import { fakeGit } from '@tests/fakes/git'

let folder = ''
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-akten-')))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

// Eine einzelne Klammer beendet den Kopf für `yaml`; was dahinter steht, ginge beim Speichern verloren.
it.each(['notiz: > %5', 'notiz: | %TAG !i! x'])(
  'überschreibt keine Akte, deren Kopf sie nicht ganz versteht (KIT-26): %s',
  async (line) => {
    const root = absolutePath(folder)
    const path = join(folder, '.minimap', 'pull-requests', 'csv.md')
    const text = `---\nschema_version: 3\nid: csv\ntitle: Test\n}\n${line}\neigen: bleibt\n---\nText\n`
    await mkdir(join(path, '..'), { recursive: true })
    await writeFile(path, text)
    const { records } = await scan(recordMemory(environmentFiles), root, fakeGit())
    for (const source of records.values())
      await persist(environmentFiles, root, { ...source.item, stage: 'design' }, source)
    expect(await readFile(path, 'utf8')).toBe(text)
  }
)

/** Mehrere Worktrees mit je einer eigenen Fassung derselben Akte; die Reihenfolge ist die des Lesens. */
async function copies(...branches: string[]) {
  const paths = branches.map((branch) => absolutePath(join(folder, branch)))
  for (const [at, path] of paths.entries()) {
    const records = join(path, '.minimap', 'pull-requests')
    await mkdir(records, { recursive: true })
    await writeFile(
      join(records, 'umbau.md'),
      `---\nschema_version: 3\nid: umbau\ntitle: Stand ${branches[at]}\nbranch: eigen\n---\nText\n`
    )
  }
  const git = fakeGit()
  git.nativeFolders.list = async () => ({ value: paths.map((path) => ({ key: path, path, busy: false })) })
  git.workflow.listWorktrees = async () => ({
    value: paths.map((path, at) => `worktree ${path}\nHEAD a\nbranch refs/heads/${branches[at]}\n\n`).join('')
  })
  return scan(recordMemory(environmentFiles), absolutePath(folder), git)
}

// So lag die Akte zu #369 vor (remote-control/264): Vier Kopien werden zugleich gelesen, die des Branches erst danach.
it.each([
  ['zuletzt', ['a', 'b', 'c', 'd', 'eigen']],
  ['zuerst', ['eigen', 'a', 'b', 'c', 'd']]
])('nimmt die Akte aus dem Worktree ihres Branches, auch wenn andere Kopien abweichen: %s', async (_when, order) => {
  const { records, conflicts } = await copies(...order)
  expect(records.get('umbau')?.item.title).toBe('Stand eigen')
  expect([...conflicts]).toEqual([])
})

it('nennt es Konflikt, wenn nur fremde Kopien da sind und sie voneinander abweichen', async () => {
  expect([...(await copies('a', 'b')).conflicts]).toEqual(['umbau'])
})
