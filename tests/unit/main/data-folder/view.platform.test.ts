// Der Datei-Port, wie ihn jeder außer dem Besitzer sieht (agenten-zugriff/65): je Handlung derselbe Grund, gleich ob es
// das Ziel gibt, und nichts ändert sich.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { agentView } from '@src/main/ports/data-folder'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { absolutePath, entryPath, type AbsolutePath, type EntryPath } from '@src/shared/brands'
import {
  contentsOf,
  DATA_NAME,
  dataFolderWorld,
  linkTo,
  OTHER_CALLERS,
  SECRET_NAME,
  SECRET_TEXT,
  SITUATIONS,
  type DataFolderWorld
} from '@tests/files/data-folder-world'

const worlds: DataFolderWorld[] = []
afterEach(async () => {
  for (const world of worlds.splice(0)) await world.dispose()
})
async function worldOf(...args: Parameters<typeof dataFolderWorld>): Promise<DataFolderWorld> {
  const world = await dataFolderWorld(...args)
  worlds.push(world)
  return world
}
const FILE = `ordner/${SECRET_NAME}.md`
const outside = { reason: 'outside' }

type Act = (files: EnvironmentFiles, environment: AbsolutePath, entry: EntryPath) => Promise<unknown>
const acts: Record<string, [Act, refused?: unknown]> = {
  readText: [(files, environment, entry) => files.readText(environment, entry)],
  readLines: [(files, environment, entry) => files.readLines(environment, entry, { from: 1, count: 5 })],
  readBytes: [(files, environment, entry) => files.readBytes(environment, entry, 100)],
  writeText: [(files, environment, entry) => files.writeText(environment, entry, 'neu', 'any')],
  update: [(files, environment, entry) => files.update(environment, entry, () => 'neu', { create: true })],
  createExclusive: [(files, environment, entry) => files.createExclusive(environment, entry, 'neu')],
  makeFolder: [(files, environment, entry) => files.makeFolder(environment, entry, { parents: true })],
  remove: [(files, environment, entry) => files.remove(environment, entry, { recursive: true })],
  removeEmptyFolder: [(files, environment, entry) => files.removeEmptyFolder(environment, entry)],
  probeMove: [(files, environment, entry) => files.probeMove(environment, entry)],
  list: [(files, environment, entry) => files.list(environment, entry)],
  kind: [(files, environment, entry) => files.kind(environment, entry)],
  kindOfLink: [(files, environment, entry) => files.kind(environment, entry, { follow: false })],
  stat: [(files, environment, entry) => files.stat(environment, entry)],
  childNames: [(files, environment, entry) => files.childNames!(environment, entry, [])],
  resolve: [(files, environment, entry) => files.resolve(environment, entry), { kind: 'outside' }],
  checkReference: [(files, environment, entry) => files.checkReference(environment, entry), undefined],
  readTextAt: [(files, environment, entry) => files.readTextAt(absolutePath(join(environment, entry)), 100), undefined],
  folderAt: [(files, environment, entry) => files.folderAt(absolutePath(join(environment, entry))), false],
  // Wer schon eine Regel trägt, wird sie mit einer zweiten nicht los.
  guarded: [(files, environment, entry) => files.guarded!(async () => false).readText(environment, entry)]
}

describe('der Datei-Port für jeden außer dem Besitzer', () => {
  it('kennt jede Methode des Ports', () => {
    expect([...Object.keys(acts), 'hash', 'writing'].filter((name) => name !== 'kindOfLink').sort()).toEqual(
      Object.keys(environmentFiles).sort()
    )
  })

  it.each([...SITUATIONS, 'beside'] as const)(
    'weist jede Handlung ab, vorhanden oder nicht, und ändert nichts: %s',
    async (situation) => {
      const { root, environment, files, entry, caller } = await worldOf(situation, { [FILE]: SECRET_TEXT })
      const before = await contentsOf(root)
      for (const kind of OTHER_CALLERS) {
        const view = agentView(files, caller(kind))
        for (const [name, [act, ...given]] of Object.entries(acts))
          for (const path of [FILE, 'ordner', 'ordner/fehlt.md']) {
            const refused = given.length ? given[0] : outside
            // Der Verweis selbst liegt in der Umgebung: `ordner` ist dort nur ein Verweis nach außen.
            if (
              ['link', 'beside'].includes(situation) &&
              path === 'ordner' &&
              ['remove', 'removeEmptyFolder', 'probeMove', 'resolve', 'kindOfLink'].includes(name)
            )
              continue
            expect([name, path, await act(view, environment, entry(path))]).toEqual([name, path, refused])
          }
      }
      expect(await contentsOf(root)).toEqual(before)
    }
  )

  it.each(SITUATIONS)('wirkt mit derselben Eingabe neben dem Datenordner: %s', async (situation) => {
    const { environment, files, entry } = await worldOf(situation, { [FILE]: SECRET_TEXT }, { open: true })
    expect(await agentView(files).readText(environment, entry(FILE))).toMatchObject({ text: SECRET_TEXT })
  })

  it('ist für den Besitzer derselbe Port, mit dem Benutzerordner und dem Datenordner als Umgebung', async () => {
    const { files, environment, data, entry } = await worldOf('above', { [FILE]: SECRET_TEXT })
    const view = agentView(files, { kind: 'owner' })
    expect(view).toBe(files)
    expect(await view.readText(environment, entry(FILE))).toMatchObject({ text: SECRET_TEXT })
    expect(await view.readText(data, entryPath(FILE))).toMatchObject({ text: SECRET_TEXT })
  })

  it('löscht und bewegt keinen Ordner, der den Datenordner mit träfe', async () => {
    const { root, files } = await worldOf('above', { [FILE]: SECRET_TEXT })
    const view = agentView(files)
    const before = await contentsOf(root)
    const top = absolutePath(root)
    expect(await view.remove(top, entryPath('home'), { recursive: true })).toEqual(outside)
    expect(await view.probeMove(top, entryPath('home'))).toEqual(outside)
    expect(await contentsOf(root)).toEqual(before)
  })
})

describe('Listen', () => {
  it('nennt weder den Datenordner noch, was darin liegt', async () => {
    const { environment, files } = await worldOf('above', { [FILE]: SECRET_TEXT }, { beside: { 'src/a.md': 'a' } })
    const view = agentView(files)
    expect(await view.list(environment, entryPath(), { links: true })).toEqual([{ name: 'src', kind: 'folder' }])
    expect(await view.list(environment, entryPath())).toEqual([{ name: 'src', kind: 'folder' }])
    expect(JSON.stringify(await files.list(environment, entryPath()))).toContain(DATA_NAME)
    expect(
      await view.childNames!(absolutePath(join(environment, '..')), entryPath('home'), [DATA_NAME, 'src'])
    ).toEqual(new Set(['a.md']))
  })

  it('zeigt einen Verweis hinein wie einen nach außen, gleich was dahinter liegt', async () => {
    const { data, root, environment, files } = await worldOf('beside', { [FILE]: SECRET_TEXT })
    await mkdir(join(root, 'aussen'))
    await writeFile(join(root, 'aussen', 'x'), '')
    await linkTo(join(root, 'aussen'), join(environment, 'raus'))
    await linkTo(join(data, 'ablage'), join(environment, 'hinein'))
    const listed = await agentView(files).list(environment, entryPath(), { links: true })
    if ('reason' in listed) throw new Error('nicht gelistet')
    expect(listed.find(({ name }) => name === 'raus')).toMatchObject({ link: { where: 'outside' } })
    for (const name of ['ordner', 'hinein'])
      expect(listed.find((entry) => entry.name === name)).toEqual({
        name,
        kind: 'link',
        link: { kind: 'file', where: 'outside' }
      })
  })
})

it('schreibt auch dann nicht hinein, wenn ein Verweis zwischen Frage und Schreiben getauscht wird', async () => {
  const world = await worldOf('above', { [FILE]: SECRET_TEXT })
  const { data, environment, rule, root } = world
  await mkdir(join(environment, 'offen'))
  await writeFile(join(environment, 'offen', `${SECRET_NAME}.md`), 'offen')
  const link = join(environment, 'weg')
  const swap = async () => {
    await rm(link)
    await linkTo(join(data, 'ordner'), link)
  }
  // Der Tausch kommt, bevor der Port auflöst; den Tausch danach prüft `swapped.platform.test.ts`.
  const late: EnvironmentFiles = {
    ...environmentFiles,
    dataFolder: rule,
    guarded(closed) {
      const guarded = environmentFiles.guarded!(closed)
      return {
        ...guarded,
        update: (async (...args: Parameters<EnvironmentFiles['update']>) => {
          await swap()
          return guarded.update(...args)
        }) as EnvironmentFiles['update'],
        createExclusive: async (...args) => {
          await swap()
          return guarded.createExclusive(...args)
        }
      }
    }
  }
  const before = [...(await contentsOf(root))].filter(([path]) => path.includes(`${DATA_NAME}/`))
  const view = agentView(late)
  await linkTo(join(environment, 'offen'), link)
  expect(await view.update(environment, entryPath('weg', `${SECRET_NAME}.md`), () => 'neu')).toEqual(outside)
  await rm(link)
  await linkTo(join(environment, 'offen'), link)
  expect(await view.createExclusive(environment, entryPath('weg', 'neu.md'), 'neu')).toEqual(outside)
  expect([...(await contentsOf(root))].filter(([path]) => path.includes(`${DATA_NAME}/`))).toEqual(before)
})

it('arbeitet in einer Sandbox im Datenordner und in ihrem Worktree wie überall', async () => {
  const { data, sandboxes, files } = await worldOf('above', { 'whiteboards/plan.json': SECRET_TEXT })
  for (const place of ['eins', 'eins-worktrees/zwei']) {
    const sandbox = absolutePath(join(sandboxes, place))
    await mkdir(sandbox, { recursive: true })
    await linkTo(join(data, 'whiteboards'), join(sandbox, 'raus'))
    const view = agentView(files)
    expect(await view.createExclusive(sandbox, entryPath('a.md'), 'eins')).toHaveProperty('version')
    expect(await view.readText(sandbox, entryPath('a.md'))).toMatchObject({ text: 'eins' })
    expect(await view.list(sandbox, entryPath(), { links: true })).toContainEqual({ name: 'a.md', kind: 'file' })
    expect(await view.readText(sandbox, entryPath('raus', 'plan.json'))).toEqual(outside)
    expect(await view.remove(sandbox, entryPath('a.md'))).toBe('removed')
  }
})
