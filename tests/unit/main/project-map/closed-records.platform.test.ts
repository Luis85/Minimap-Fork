/** Was zwischen zwei Durchgängen gesperrt wird, fehlt der Projektkarte im nächsten, auch aus Gemerktem (remote-control/538). */
import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { recordMemory } from '@src/main/pull-requests/record-memory'
import { absolutePath, entryPath } from '@src/shared/brands'
import { dataFolderWorld, linkTo } from '@tests/files/data-folder-world'
import { followedMap } from '@tests/support/project-map-passes'
import { recorded } from '@tests/support/pull-request-records'

const LIMIT = { timeout: 60_000 }
const RECORDS = '.minimap/pull-requests'
/** Erst danach gibt die Auflistung einer frischen Datei einen Stempel, und erst damit gilt Gemerktes. */
const SETTLED_MS = 3_300

/** Drei Arbeitskopien mit je einer eigenen Akte, zweimal gelesen; `reads`: die seither gelesenen. */
async function setup() {
  const credentials: string[] = []
  const world = await dataFolderWorld(
    'above',
    {},
    {
      credentials,
      beside: { '.git/HEAD': 'ref: refs/heads/main\n', ...recorded('pr-a', { title: 'Titel pr-a' }).file }
    }
  )
  onTestFinished(world.dispose)
  const { environment, data } = world
  const tree = (name: string) => absolutePath(join(environment, '.claude', 'worktrees', name))
  const trees = { main: environment, 'feature/pr-b': tree('b'), 'feature/pr-c': tree('c') }
  const place = (folder: string, id: string) => join(folder, RECORDS, `${id}.md`)
  async function put(folder: string, id: string, title: string) {
    await mkdir(join(folder, RECORDS), { recursive: true })
    await writeFile(place(folder, id), Object.values(recorded(id, { title }).file)[0]!)
  }
  await put(trees['feature/pr-b'], 'pr-b', 'Titel pr-b')
  await put(trees['feature/pr-c'], 'pr-c', 'Titel pr-c')
  await new Promise((done) => setTimeout(done, SETTLED_MS))
  const reads: string[] = []
  /** Zählt an jeder Sicht: Das Gedächtnis legt seine über die des Aufrufers. */
  const counted = (files: typeof world.files): typeof world.files => ({
    ...files,
    readText(...call) {
      if (call[1].startsWith(RECORDS)) reads.push(call[1].slice(RECORDS.length + 1))
      return files.readText(...call)
    },
    guarded: (...asked) => counted(files.guarded!(...asked) as typeof files)
  })
  const map = await followedMap(counted(world.files), trees)
  onTestFinished(map.stop)
  await map.next()
  for (const id of ['pr-a', 'pr-b', 'pr-c']) expect(map.shown()).toContain(`Titel ${id}`)
  reads.length = 0
  return { files: world.files, map, trees, data, credentials, place, put, reads }
}

it('ohne Änderung liest sie auch auf der Platte und mit Sperre nichts', LIMIT, async () => {
  const { map, reads } = await setup()
  await map.next()
  expect(reads).toEqual([])
})

it(
  'nennt die Liste der Zugangsdaten jetzt eine Akte, ist sie weg, und alles andere wird neu gelesen',
  LIMIT,
  async () => {
    const { map, credentials, reads } = await setup()
    credentials.push('pr-b.md')
    await map.next()
    expect(map.shown()).not.toContain('Titel pr-b')
    expect(map.shown()).toContain('Titel pr-c')
    expect(reads).toEqual(expect.arrayContaining(['pr-a.md', 'pr-c.md']))
  }
)

it('eine Akte, die jetzt ein Verweis in den Datenordner ist, fehlt', LIMIT, async () => {
  const { map, trees, data, place, put } = await setup()
  await put(data, 'pr-b', 'Titel gesperrt')
  const path = place(trees['feature/pr-b'], 'pr-b')
  await rm(path)
  await linkTo(place(data, 'pr-b'), path)
  await map.next()
  expect(map.shown()).not.toMatch(/Titel pr-b|Titel gesperrt/)
  expect(map.shown()).toContain('Titel pr-c')
})

it('ein Ordner, der gegen einen Verweis in den Datenordner getauscht wurde, nennt nichts mehr', LIMIT, async () => {
  const { map, trees, data, place } = await setup()
  const folder = dirname(place(trees['feature/pr-c'], 'pr-c'))
  const moved = join(data, 'akten')
  // Dieselben Dateien mit denselben Stempeln, nur an einem gesperrten Ort.
  await rename(folder, moved)
  await linkTo(moved, folder)
  await map.next()
  expect(map.shown()).not.toContain('Titel pr-c')
  expect(map.shown()).toContain('Titel pr-b')
})

it('was ein Lesen nur überging und inzwischen zu ist, kommt nicht aus dem Gemerkten zurück', LIMIT, async () => {
  const { files, trees, data, place, put, credentials } = await setup()
  const tree = trees['feature/pr-b']
  await put(tree, 'pr-d', 'Titel pr-d')
  const memory = recordMemory(files)
  const read = async (wanted?: (id: string) => boolean) =>
    JSON.stringify(await memory.read(tree, entryPath(RECORDS), wanted))
  await new Promise((done) => setTimeout(done, SETTLED_MS))
  expect(await read()).toMatch(/Titel pr-b.*Titel pr-d/)
  await put(data, 'pr-b', 'Titel gesperrt')
  await rm(place(tree, 'pr-b'))
  await linkTo(place(data, 'pr-b'), place(tree, 'pr-b'))
  await read((id) => id !== 'pr-b')
  expect(await read()).not.toMatch(/Titel pr-b|Titel gesperrt/)
  credentials.push('pr-d.md')
  await read((id) => id !== 'pr-d')
  expect(await read()).not.toContain('Titel pr-d')
})
