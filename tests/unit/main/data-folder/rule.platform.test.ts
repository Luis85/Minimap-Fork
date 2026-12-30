// Die eine Frage nach Minimaps Datenordner (agenten-zugriff/65) gegen echte Ordner und Verweise.
import { CREDENTIAL_FILES } from '@src/shared/credential-files'
import { mkdir, readFile, rename, symlink, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { realPlaces } from '@src/main/adapters/node-files/real-places'
import { pathPlatform } from '@src/main/adapters/platform'
import { createDataFolder } from '@src/main/data-folder'
import { APP_FILES } from '@src/main/ports/app-data'
import type { RealPlace } from '@src/main/ports/real-places'
import { RECIPIENT } from '@src/main/ports/data-folder'
import {
  contentsOf,
  DATA_NAME,
  dataFolderWorld,
  linkTo,
  OTHER_CALLERS,
  SITUATIONS,
  type DataFolderWorld,
  type Situation
} from '@tests/files/data-folder-world'

const windows = process.platform === 'win32'
const worlds: DataFolderWorld[] = []
afterEach(async () => {
  for (const world of worlds.splice(0)) await world.dispose()
})
async function worldOf(...args: Parameters<typeof dataFolderWorld>): Promise<DataFolderWorld> {
  const world = await dataFolderWorld(...args)
  worlds.push(world)
  return world
}
const STORED = { 'ablage/a.md': 'a', 'whiteboards/plan.json': '{}', 'whiteboards-personal.json': '{}' }

describe('ob ein Pfad im Datenordner liegt', () => {
  it('sperrt den Ordner selbst, was darin liegt, und Sicherungen, für jeden außer dem Besitzer', async () => {
    const { data, rule, caller } = await worldOf('above', { ...STORED, 'autopilot.json.corrupt-2026': 'x' })
    await mkdir(join(data, 'session-backup-abc'))
    const paths = [
      data,
      ...['ablage/a.md', 'autopilot.json.corrupt-2026', 'session-backup-abc'].map((n) => join(data, n))
    ]
    for (const path of paths) {
      for (const kind of OTHER_CALLERS)
        expect([path, kind, await rule.closed(path, caller(kind))]).toEqual([path, kind, true])
      expect(await rule.closed(path, { kind: 'owner' })).toBe(false)
    }
  })

  it('sperrt ein Ziel, das es noch nicht gibt, auch hinter einem Verweis ins Leere', async () => {
    const { data, environment, root, rule } = await worldOf('beside', STORED)
    expect(await rule.closed(join(data, 'neu', 'tief', 'b.md'), RECIPIENT)).toBe(true)
    expect(await rule.closed(join(environment, 'ablage', 'neu.md'), RECIPIENT)).toBe(true)
    expect(await rule.closed(join(environment, 'neu.md'), RECIPIENT)).toBe(false)
    if (windows) return
    await symlink(join(data, 'fehlt'), join(environment, 'leer'))
    await symlink(join(root, 'fehlt'), join(environment, 'leer-daneben'))
    expect(await rule.closed(join(environment, 'leer', 'x'), RECIPIENT)).toBe(true)
    expect(await rule.closed(join(environment, 'leer-daneben', 'x'), RECIPIENT)).toBe(false)
  })

  it('folgt einer Kette von Verweisen und lässt den Verweis selbst außerhalb liegen', async () => {
    const { data, environment, root, rule } = await worldOf('beside', STORED)
    await mkdir(join(data, 'whiteboards'))
    await linkTo(join(data, 'whiteboards'), join(root, 'erster'))
    await linkTo(join(root, 'erster'), join(environment, 'zweiter'))
    const path = join(environment, 'zweiter')
    expect(await rule.closed(join(path, 'plan.json'), RECIPIENT)).toBe(true)
    expect(await rule.closed(path, RECIPIENT)).toBe(true)
    expect(await rule.closed(path, RECIPIENT, { follow: false })).toBe(false)
  })

  it('lässt einen Nachbarn mit gleichem Namensanfang offen', async () => {
    const { data, rule } = await worldOf('above', STORED)
    await mkdir(`${data}-kopie`)
    expect(await rule.closed(`${data}-kopie`, RECIPIENT)).toBe(false)
    expect(await rule.closed(join(`${data}-kopie`, 'neu.md'), RECIPIENT)).toBe(false)
  })

  it('sperrt mit dem ganzen Baum auch den Ordner über dem Datenordner', async () => {
    const { environment, rule } = await worldOf('above', STORED)
    expect(await rule.closed(environment, RECIPIENT)).toBe(false)
    expect(await rule.closed(environment, RECIPIENT, { tree: true })).toBe(true)
  })

  it('hält für gesperrt, was sich nicht auflösen lässt', async () => {
    const { environment, rule } = await worldOf('beside', STORED)
    expect(await rule.closed('ohne/wurzel', RECIPIENT)).toBe(true)
    expect(await rule.closed(join(environment, 'a\0b'), RECIPIENT)).toBe(true)
    if (windows) return
    await symlink(join(environment, 'kreis-b'), join(environment, 'kreis-a'))
    await symlink(join(environment, 'kreis-a'), join(environment, 'kreis-b'))
    expect(await rule.closed(join(environment, 'kreis-a'), RECIPIENT)).toBe(true)
  })

  it('bezieht einen Pfad aus Git auf den Hauptordner, auch wenn es die Datei nicht mehr gibt', async () => {
    const { environment, rule } = await worldOf('above', STORED)
    expect(await rule.closedInRepository(environment, `${DATA_NAME}/geloescht.md`, RECIPIENT)).toBe(true)
    expect(await rule.closedInRepository(environment, 'src/geloescht.md', RECIPIENT)).toBe(false)
    expect(await rule.closedInRepository(environment, `${DATA_NAME}/geloescht.md`, { kind: 'owner' })).toBe(false)
  })
})

describe('die Lage der Umgebung', () => {
  const lage = async (situation: Situation) => {
    const world = await worldOf(situation, { 'ordner/a.md': 'a' })
    return { ...world, path: join(world.environment, world.entry('ordner/a.md')) }
  }
  it.each([...SITUATIONS, 'beside'] as const)('ändert nichts an der Antwort: %s', async (situation) => {
    const { path, rule, caller, files, environment, entry } = await lage(situation)
    for (const kind of OTHER_CALLERS) expect([kind, await rule.closed(path, caller(kind))]).toEqual([kind, true])
    expect(await rule.closed(path, { kind: 'owner' })).toBe(false)
    // Daneben führt der Verweis schon für den Datei-Port hinaus.
    const read = situation === 'beside' ? { reason: 'outside' } : { text: 'a' }
    expect(await files.readText(environment, entry('ordner/a.md'))).toMatchObject(read)
  })

  it('lässt nur den Werkzeugsatz „extensions“ in den Ordner der einen Erweiterung', async () => {
    const { data, rule, caller } = await worldOf('above', STORED)
    const tools = caller('extension-tools')
    expect(await rule.closed(join(data, 'extensions', 'meine', 'main.ts'), tools)).toBe(false)
    for (const path of ['extensions', 'extensions/andere/main.ts', 'whiteboards'])
      expect([path, await rule.closed(join(data, path), tools)]).toEqual([path, true])
    await linkTo(join(data, 'whiteboards'), join(data, 'extensions', 'meine'))
    expect(await rule.closed(join(data, 'extensions', 'meine', 'plan.json'), tools)).toBe(true)
    // Ein Ordner, der keine installierte Erweiterung ist, wird durch den Werkzeugsatz keiner.
    const wrong = { kind: 'extension-tools', folder: join(data, 'whiteboards') } as const
    expect(await rule.closed(join(data, 'whiteboards'), wrong)).toBe(true)
  })

  it('lässt die Sandboxes offen, aber keinen Verweis aus ihnen hinaus', async () => {
    const { data, sandboxes, rule } = await worldOf('above', STORED)
    const sandbox = join(sandboxes, 'eins')
    await mkdir(join(sandbox, 'worktrees', 'zwei'), { recursive: true })
    await linkTo(join(data, 'whiteboards'), join(sandbox, 'raus'))
    expect(await rule.closed(join(sandbox, 'neu.md'), RECIPIENT)).toBe(false)
    expect(await rule.closed(join(sandbox, 'worktrees', 'zwei', 'a.md'), RECIPIENT)).toBe(false)
    expect(await rule.closed(join(sandbox, 'raus', 'plan.json'), RECIPIENT)).toBe(true)
  })
})

describe('die Funde einer Suche', () => {
  it('zählt über dem Datenordner alles darin als gesperrt, außer den Sandboxes', async () => {
    const { environment, rule } = await worldOf('above', STORED)
    const closed = await rule.closedUnder(environment, RECIPIENT)
    const entries = [`${DATA_NAME}/a`, DATA_NAME, `${DATA_NAME}-neben/a`, `${DATA_NAME}/Sandboxes/x/a`, 'src/a']
    expect(entries.map(closed)).toEqual([true, true, false, false, false])
    expect(entries.map(await rule.closedUnder(environment, { kind: 'owner' }))).toEqual(entries.map(() => false))
  })

  it('sperrt im Datenordner alles, in einer Sandbox und daneben nichts', async () => {
    const inside = await worldOf('inside', STORED)
    expect((await inside.rule.closedUnder(inside.environment, RECIPIENT))('a')).toBe(true)
    await mkdir(join(inside.sandboxes, 'eins'), { recursive: true })
    expect((await inside.rule.closedUnder(join(inside.sandboxes, 'eins'), RECIPIENT))('a')).toBe(false)
    expect((await inside.rule.closedUnder(join(inside.root, 'anderswo'), RECIPIENT))('a')).toBe(false)
    expect((await inside.rule.closedUnder('ohne/wurzel', RECIPIENT))('a')).toBe(true)
  })
})

describe('viele Dateien eines Ordners im Repository', () => {
  it.each(['above', 'inside', 'link', 'beside'] as const)('antwortet wie die einzelne Frage: %s', async (situation) => {
    const { data, sandboxes, environment, rule, caller } = await worldOf(situation, STORED)
    await mkdir(join(sandboxes, 'eins'), { recursive: true })
    await mkdir(join(environment, 'src'), { recursive: true })
    await writeFile(join(environment, 'src', 'a.ts'), 'a')
    await linkTo(data, join(environment, 'src', 'hinein'))
    await linkTo(environment, join(sandboxes, 'zurueck'))
    if (!windows) await symlink(join(data, 'fehlt'), join(environment, 'src', 'leer'))
    const names = ['a.ts', 'hinein', 'leer', 'fehlt', DATA_NAME, 'a.md', 'ablage', 'Sandboxes', 'eins', 'zurueck', '..']
    const folders = ['', 'src', 'weg/tief', 'ablage', DATA_NAME, `${DATA_NAME}/ablage`, `${DATA_NAME}/Sandboxes`]
    for (const kind of [...OTHER_CALLERS, 'owner' as const]) {
      const who = kind === 'owner' ? { kind } : caller(kind)
      for (const folder of folders) {
        const ask = await rule.closedInRepositoryFolder(environment, folder, who)
        for (const name of names) {
          const single = await rule.closedInRepository(environment, `${folder}/${name}`, who)
          expect([kind, folder, name, await ask(name)]).toEqual([kind, folder, name, single])
        }
      }
    }
  })

  it('löst den Ordner einmal auf, gleich wie viele Dateien er hat', async () => {
    const { environment, data, sandboxes } = await worldOf('above', STORED)
    const placeOf = vi.fn(realPlaces.placeOf)
    const linksIn = vi.fn(realPlaces.linksIn)
    const rule = createDataFolder({
      credentialFiles: () => CREDENTIAL_FILES,
      ...{ places: { ...realPlaces, placeOf, linksIn }, platform: pathPlatform, personalFiles: [] },
      ...{ folder: data, sandboxes }
    })
    const ask = await rule.closedInRepositoryFolder(environment, 'neu', RECIPIENT)
    for (let at = 0; at < 20_000; at++) expect(ask(`${at}.txt`)).toBe(false)
    // Der Ordner selbst, der Datenordner und der der Sandboxes.
    expect(placeOf).toHaveBeenCalledTimes(3)
    expect(linksIn).toHaveBeenCalledTimes(1)
  })

  it('fragt jeden Namen einzeln, wenn sich der Ordner nicht lesen lässt', async () => {
    const { environment, data, sandboxes } = await worldOf('above', STORED)
    await linkTo(data, join(environment, 'hinein'))
    const rule = createDataFolder({
      credentialFiles: () => CREDENTIAL_FILES,
      ...{ places: { ...realPlaces, linksIn: async () => undefined }, platform: pathPlatform, personalFiles: [] },
      ...{ folder: data, sandboxes }
    })
    const ask = await rule.closedInRepositoryFolder(environment, '', RECIPIENT)
    expect([await ask('hinein'), await ask('a.ts')]).toEqual([true, false])
  })
})

describe('die persönlichen Whiteboards', () => {
  it.each([
    ['whiteboards', true],
    ['whiteboards/plan.json', true],
    ['whiteboards/neu/tief.json', true],
    ['whiteboards-personal.json.corrupt-2026', true],
    [APP_FILES.whiteboardsPersonal, true],
    [APP_FILES.whiteboardViews, true],
    ['settings.json', false],
    ['ablage/whiteboards', false],
    ['.', false]
  ])('%s: %s', async (name, expected) => {
    const { data, rule } = await worldOf('above', STORED)
    expect(await rule.personalWhiteboard(join(data, name))).toBe(expected)
  })
  it('erkennt sie hinter einem Verweis, nicht aber im Projekt', async () => {
    const { environment, rule } = await worldOf('beside', STORED)
    expect(await rule.personalWhiteboard(join(environment, 'whiteboards', 'plan.json'))).toBe(false)
    const { data, environment: other, rule: own } = await worldOf('beside', { 'ablage/a.md': 'a' })
    await mkdir(join(data, 'whiteboards'))
    await linkTo(join(data, 'whiteboards'), join(other, 'boards'))
    expect(await own.personalWhiteboard(join(other, 'boards', 'neu.json'))).toBe(true)
  })
})

// Groß und Klein, Umlaute und Kurznamen, so wie dieses System sie vergleicht.
describe('die Schreibung', () => {
  const sameFile = async (path: string) =>
    readFile(path, 'utf8').then(
      () => true,
      () => false
    )

  it('sperrt den Ordner in jeder Schreibung, unter der ihn das System öffnet', async () => {
    const { data, rule } = await worldOf('above', { 'ablage/a.md': 'a' })
    const other = join(data, '..', basename(data).toUpperCase())
    // Unter Linux ist das ein anderer Ordner, unter Windows und macOS derselbe.
    expect(await rule.closed(join(other, 'ablage', 'a.md'), RECIPIENT)).toBe(
      await sameFile(join(other, 'ablage', 'a.md'))
    )
    expect(await rule.closed(join(other, 'neu.md'), RECIPIENT)).toBe(await sameFile(join(other, 'ablage', 'a.md')))
  })

  it('sperrt den Ordner mit Umlaut in beiden Schreibungen, wo das System sie gleich liest', async () => {
    const { data, root, sandboxes } = await worldOf('above', {})
    const composed = join(root, 'Müll'.normalize('NFC'))
    await rename(data, composed)
    await writeFile(join(composed, 'a.md'), 'a')
    const { realPlaces } = await import('@src/main/adapters/node-files/real-places')
    const { pathPlatform } = await import('@src/main/adapters/platform')
    const rule = createDataFolder({
      credentialFiles: () => CREDENTIAL_FILES,
      personalFiles: [],
      places: realPlaces,
      platform: pathPlatform,
      folder: composed,
      sandboxes
    })
    const other = join(root, 'Müll'.normalize('NFD'), 'a.md')
    expect(await rule.closed(join(composed, 'a.md'), RECIPIENT)).toBe(true)
    expect(await rule.closed(other, RECIPIENT)).toBe(await sameFile(other))
  })

  it.skipIf(!windows)('sperrt unter Windows den Kurznamen und einen Punkt am Ende', async () => {
    const { data, environment, rule } = await worldOf('above', { 'ablage/a.md': 'a' })
    const short = join(environment, 'MINIMA~1')
    if (await sameFile(join(short, 'ablage', 'a.md')))
      expect(await rule.closed(join(short, 'ablage', 'a.md'), RECIPIENT)).toBe(true)
    expect(await rule.closed(`${data}.\\ablage\\a.md`, RECIPIENT)).toBe(true)
  })
})

describe('ohne Kennungen des Dateisystems', () => {
  const place = (path: string, missing = 0): RealPlace => ({ path, ids: [undefined], missing })
  const rule = createDataFolder({
    credentialFiles: () => CREDENTIAL_FILES,
    personalFiles: [],
    places: {
      ...realPlaces,
      placeOf: async (path) => (path.includes('unklar') ? undefined : place(path)),
      linksIn: async () => []
    },
    platform: 'darwin',
    folder: '/Users/a/Minimap',
    sandboxes: '/Users/a/Minimap/Sandboxes'
  })
  it('vergleicht die Namen ohne Groß und klein', async () => {
    expect(await rule.closed('/users/a/minimap/x', RECIPIENT)).toBe(true)
    expect(await rule.closed('/users/a/minimapp/x', RECIPIENT)).toBe(false)
    expect(await rule.closed('/unklar', RECIPIENT)).toBe(true)
    expect(await rule.personalWhiteboard('/Users/a/Minimap/Whiteboards/x')).toBe(true)
    expect(await rule.personalWhiteboard('/unklar')).toBe(true)
  })
})

it('ändert nichts beim Fragen', async () => {
  const { root, data, rule } = await worldOf('above', STORED)
  const before = await contentsOf(root)
  await rule.closed(join(data, 'neu', 'x'), RECIPIENT, { tree: true })
  expect(await contentsOf(root)).toEqual(before)
})
