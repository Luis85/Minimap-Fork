/**
 * Neben einer beschädigten Akte entsteht für ihren Branch kein zweiter Pull Request (native-pull-requests/34), mit echten
 * Dateien und echtem Git: je Schaden, je Weg und je Ort der Akte. Die übrigen Fälle stehen in `second-record.test.ts`.
 */
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createPullRequests } from '@src/main/pull-requests'
import { absolutePath } from '@src/shared/brands'
import { exec, ok, repo } from './repo'

let folder = ''
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-zweite-')))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

const records = join('.minimap', 'pull-requests')
const file = '.minimap/pull-requests/pr-alt-1234567.md'
const branch = 'feature/csv'
const healthy = `---\nschema_version: 3\nid: pr-alt-1234567\ntitle: Alt\nstage: design\nbranch: ${branch}\nbase: main\n---\n\n# Alt\n`
const head = (lines: string) => healthy.replace('base: main\n', `base: main\n${lines}\n`)
const damages: [name: string, text: string, kind: string][] = [
  ['unbekannte Stufe', healthy.replace('stage: design', 'stage: quatsch'), 'not-valid'],
  ['neuere Fassung', healthy.replace('schema_version: 3', 'schema_version: 5'), 'newer-version'],
  [
    'Konfliktmarken um den Titel',
    healthy.replace('title: Alt', '<<<<<<< HEAD\ntitle: Alt\n=======\ntitle: Neu\n>>>>>>> andere'),
    'syntax'
  ],
  ['einzelne Klammer', head('}'), 'syntax'],
  ['doppelter Schlüssel', head('eigen: 1\neigen: 2'), 'duplicate-key']
]

/** Ein echtes Repo mit der Akte im geöffneten Ordner oder in einer anderen Arbeitskopie. */
async function project(text: string, elsewhere: boolean) {
  const { root, parts, contextId } = await repo(folder)
  const git = async (...args: string[]) => (await exec('git', args, { cwd: root })).stdout
  const folders = [root]
  const addTree = async (name: string, ...args: string[]) => {
    const path = absolutePath(join(folder, name))
    await git('worktree', 'add', '-q', path, ...args)
    folders.push(path)
    return path
  }
  const made = parts.git.nativeFolders.list
  parts.git.nativeFolders.list = async (env) => {
    const known = ok((await made(env)) as Parameters<typeof ok>[0]) as { path: string }[]
    const paths = new Set([...known.map(({ path }) => absolutePath(path)), ...folders])
    return { value: [...paths].map((path) => ({ path, key: path, busy: false })) }
  }
  const home = elsewhere ? await addTree('zwei', '-b', 'zwei') : root
  const write = async (next: string) => {
    await mkdir(join(home, records), { recursive: true })
    await writeFile(join(home, file), next)
  }
  await write(text)
  const service = createPullRequests(parts)
  const create = (reuse = false) =>
    service.create(root, {
      ...{ title: 'Neu', description: '', tickets: [], contextId, base: 'main', branch },
      ...(reuse && { reuse })
    })
  /** Alles, was ein Anlegen verändern könnte: Branches, Arbeitskopien, Zuordnungen, Akten und die Datei selbst. */
  const stored = async () => ({
    ...{ branches: await git('branch', '--list'), trees: await git('worktree', 'list') },
    assigned: await parts.workContexts.assignments(root),
    names: await Promise.all(folders.map((one) => readdir(join(one, records)).catch(() => []))),
    text: await readFile(join(home, file), 'utf8')
  })
  const assign = (path: ReturnType<typeof absolutePath>) => parts.workContexts.assign(root, contextId, path)
  return { root, home, write, create, stored, git, addTree, assign, service }
}

const places = damages.flatMap(([name, text, kind]) => [
  { name, text, kind, elsewhere: false, where: 'im geöffneten Ordner' },
  { name, text, kind, elsewhere: true, where: 'in einer anderen Arbeitskopie' }
])

it.each(places)('ändert auf keinem Weg etwas und nennt Datei und Grund: $name, $where', async (one) => {
  const { home, create, stored, git, addTree, assign, service, root } = await project(one.text, one.elsewhere)
  const refused = {
    reason: 'damaged',
    damage: { kind: one.kind, file, ...(one.elsewhere && { folder: home }) }
  }
  const refuses = async (reuse: boolean) => {
    const before = await stored()
    expect(await create(reuse)).toMatchObject(refused)
    expect(await stored()).toEqual(before)
  }
  await refuses(false)
  await git('branch', branch)
  await refuses(false)
  const path = await addTree('csv', branch)
  expect(await assign(path)).toHaveProperty('value')
  await refuses(true)
  await refuses(false)
  expect(ok(await service.list(root)).lockedBranches).toEqual([branch])
})

it('gilt nach der Reparatur wieder die heutige Regel: offen belegt den Branch, gemergt nicht', async () => {
  const { root, write, create, addTree, assign, service } = await project(damages[0]![1], false)
  await assign(await addTree('csv', '-b', branch))
  expect(await create(true)).toMatchObject({ reason: 'damaged' })
  await write(healthy)
  expect(await create(true)).toEqual({ reason: 'conflict' })
  expect(ok(await service.list(root))).not.toHaveProperty('lockedBranches')
  await write(healthy.replace('base: main\n', 'base: main\nlocal_merged_at: "2026-01-01"\n'))
  expect(await create(true)).toMatchObject({ value: { branch } })
})

it('nennt zu jeder Datei ihren eigenen Schaden, auch wenn eine unlesbare Kopie die gezeigte sperrt', async () => {
  // `zwei` ist lesbar beschädigt und steht in der Liste, maßgeblich ist die unlesbare im Ordner des Branches.
  const { home, create, addTree, root, service } = await project(damages[3]![1], true)
  const csv = await addTree('csv', '-b', branch)
  await mkdir(join(csv, records), { recursive: true })
  await writeFile(join(csv, file), damages[0]![1])
  const [item] = ok(await service.list(root)).items
  expect(item?.damage).toEqual({ kind: 'not-valid', field: 'stage', file, folder: csv, shown: home })
  // Der Branch steht in beiden; genannt ist die erste nach dem Pfad, mit ihrem Fehler.
  expect(await create()).toMatchObject({
    reason: 'damaged',
    damage: { kind: 'not-valid', field: 'stage', folder: csv }
  })
  await rm(join(csv, file))
  await writeFile(join(csv, file), damages[0]![1].replace(`branch: ${branch}`, 'branch: [x]'))
  const refused = await create()
  expect(refused).toMatchObject({ reason: 'damaged', damage: { kind: 'syntax', file, folder: home } })
  expect(refused).not.toHaveProperty('damage.shown')
  expect(refused).not.toHaveProperty('damage.field')
})
