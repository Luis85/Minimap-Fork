// Niemand tauscht zwischen der Frage an die Regel und dem Zugriff einen Verweis (agenten-zugriff/65, M2-68): Der Tausch
// kommt hier gezielt unmittelbar vor oder nach jeder Antwort der Regel, für jede Handlung des Datei-Ports und für beide
// Türen (`door.ts`). Dazu ein kurzes Rennen gegen einen zweiten Prozess, der ununterbrochen tauscht.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { heldDoor, outside, watchedDoor, type Door } from '@src/main/adapters/node-files/door'
import { filesThrough } from '@src/main/adapters/node-files/text-files'
import { ripgrepFolderSearch } from '@src/main/adapters/ripgrep/folder-search'
import { folderTools } from '@src/main/local-agent/folder-tools'
import { createToolRegistry } from '@src/main/local-agent/registry'
import { RECIPIENT, type ClosedAt } from '@src/main/ports/data-folder'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { absolutePath, entryPath, type AbsolutePath, type EntryPath } from '@src/shared/brands'
import { contentsOf, linkTo, SECRET_NAME, SECRET_TEXT, type DataFolderWorld } from '@tests/files/data-folder-world'
import { SWAPPED_FILE as FILE, SWAPPED_FOLDER as FOLDER, swappableWorld, swapper } from '@tests/files/data-folder-swap'

let world: DataFolderWorld | undefined
afterEach(async () => {
  await world?.dispose()
  world = undefined
})

const prepared = async (): Promise<DataFolderWorld> => (world = await swappableWorld())

type Act = (files: EnvironmentFiles, environment: AbsolutePath, entry: EntryPath) => Promise<unknown>
const acts: Record<string, [Act, name?: string]> = {
  readText: [(files, environment, entry) => files.readText(environment, entry)],
  readLines: [(files, environment, entry) => files.readLines(environment, entry, { from: 1, count: 5 })],
  readBytes: [
    async (files, environment, entry) => {
      const read = await files.readBytes(environment, entry, 100)
      return 'data' in read ? Buffer.from(read.data).toString() : read
    }
  ],
  readTextAt: [(files, environment, entry) => files.readTextAt(absolutePath(join(environment, entry)), 100)],
  readTextAtFollowed: [
    (files, environment, entry) => files.readTextAt(absolutePath(join(environment, entry)), 100, { follow: true })
  ],
  writeText: [(files, environment, entry) => files.writeText(environment, entry, 'neu', 'any')],
  update: [(files, environment, entry) => files.update(environment, entry, (text) => `${text}!`)],
  createExclusive: [(files, environment, entry) => files.createExclusive(environment, entry, 'neu'), 'neu.md'],
  makeFolder: [(files, environment, entry) => files.makeFolder(environment, entry), 'neu'],
  makeFolders: [(files, environment, entry) => files.makeFolder(environment, entry, { parents: true }), 'neu/darin'],
  remove: [(files, environment, entry) => files.remove(environment, entry)],
  removeTree: [(files, environment, entry) => files.remove(environment, entry, { recursive: true }), 'unten'],
  removeEmptyFolder: [(files, environment, entry) => files.removeEmptyFolder(environment, entry), 'leer'],
  probeMove: [(files, environment, entry) => files.probeMove(environment, entry)],
  list: [(files, environment, entry) => files.list(environment, entry, { links: true, stamps: true }), 'unten'],
  childNames: [(files, environment) => files.childNames!(environment, entryPath(FOLDER), ['unten'])],
  resolve: [(files, environment, entry) => files.resolve(environment, entry)],
  stat: [(files, environment, entry) => files.stat(environment, entry)],
  kind: [(files, environment, entry) => files.kind(environment, entry)]
}

const doors: [string, (closed: ClosedAt) => Door][] = [
  ...(process.platform === 'linux' ? ([['festgehalten', heldDoor]] as [string, typeof heldDoor][]) : []),
  ['verglichen', watchedDoor]
]

/** Alles unter dem Datenordner, wie es ist. */
const stored = ({ data }: DataFolderWorld) => contentsOf(data)
const shownIn = (answer: unknown) =>
  JSON.stringify(answer instanceof Set ? [...answer] : (answer ?? null)).replaceAll('"offen"', '')

/**
 * Führt `act` aus und tauscht unmittelbar vor oder nach der Antwort Nummer `turn` der Regel. `false`: So oft fragt die
 * Handlung nicht.
 */
async function swappedAt(door: (closed: ClosedAt) => Door, name: string, turn: number, when: 'davor' | 'danach') {
  const given = await prepared()
  const swap = swapper(given)
  const { environment, rule } = given
  const secret = (await given.files.stat(given.data, entryPath('ziel', FILE))) as { identity: string }
  const before = await stored(given)
  let asked = 0
  const files = filesThrough(
    door(async (path, options) => {
      const mine = ++asked === turn
      if (mine && when === 'davor') await swap()
      const answer = await rule.closed(path, RECIPIENT, options)
      if (mine && when === 'danach') await swap()
      return answer
    })
  )
  const [act, at = FILE] = acts[name]!
  const answer = await act(files, environment, entryPath(FOLDER, at))
  const told = shownIn(answer)
  return { asked: asked >= turn, told, leaked: [SECRET_TEXT, SECRET_NAME, secret.identity], before, given }
}

describe.each(doors)('ein Tausch zwischen Frage und Zugriff, %s', (_name, door) => {
  it.each(Object.keys(acts).flatMap((name) => (['davor', 'danach'] as const).map((when) => [name, when] as const)))(
    '%s, %s: kein Inhalt, kein Name, keine Änderung im Datenordner',
    { timeout: 60_000 },
    async (name, when) => {
      let turns = 0
      for (let turn = 1; ; turn++) {
        const { asked, told, leaked, before, given } = await swappedAt(door, name, turn, when)
        for (const secret of leaked) expect(told).not.toContain(secret)
        // Ohne `openat` lässt sich eine Änderung nicht verhindern, nur bemerken (siehe `door.ts`).
        if (door === heldDoor) expect(await stored(given)).toEqual(before)
        else if ([...(await stored(given))].join() !== [...before].join()) expect(told).toBe('{"reason":"outside"}')
        await given.dispose()
        if (!asked) break
        turns++
      }
      expect(turns).toBeGreaterThan(0)
    }
  )
})

it('die Probe selbst: Wer fragt und dann den Pfad noch einmal auflöst, fällt auf', async () => {
  const naive = (closed: ClosedAt): Door => ({
    closed,
    within: () => naive(closed),
    read: async (target, step) => ((await closed(target)) ? outside : step(target, async () => {})),
    look: async (target, step) => ((await closed(target)) ? outside : step(target)),
    near: async (target, step) => ((await closed(target)) ? outside : step(target))
  })
  // Die erste Frage gilt dem genannten Namen (agenten-zugriff/73), die zweite stellt die Tür vor dem Zugriff.
  const read = await swappedAt(naive, 'readText', 2, 'danach')
  expect(read.told).toContain(SECRET_TEXT)
  await read.given.dispose()
  const { before, given } = await swappedAt(naive, 'writeText', 2, 'danach')
  expect(await stored(given)).not.toEqual(before)
})

/**
 * Tauscht ohne Pause in einem eigenen Prozess, bis seine Eingabe endet: den Verweis `rennen` zwischen beiden Zielen, und
 * den Ordner `weg` gegen einen Verweis in den Datenordner. Der erste Tausch trifft, wer nach der Frage noch einmal
 * auflöst, der zweite, wer danach noch den aufgelösten Pfad benutzt.
 */
const SWAPPING = `const { renameSync, symlinkSync } = require('node:fs')
const [home, secret] = process.argv.slice(1)
process.chdir(home)
process.stdin.resume().on('end', () => process.exit())
const put = (target, path) => {
  symlinkSync(target, 'neu')
  renameSync('neu', path)
}
const run = () => {
  for (let i = 0; i < 100; i++) {
    put(secret, 'rennen')
    put('fest', 'rennen')
    renameSync('weg', 'beiseite')
    put(secret, 'weg')
    renameSync('weg', 'alt')
    renameSync('beiseite', 'weg')
  }
  setImmediate(run)
}
run()`

/** So oft liest das Rennen; von Hand auch länger. */
const CALLS = Number(process.env['MINIMAP_RACE_CALLS'] ?? 1500)

// Unter Windows ersetzt `rename` keinen Verweis auf einen Ordner.
it.skipIf(process.platform === 'win32').each([...doors, ['wie die App', undefined]] as const)(
  'read_file gegen einen Prozess, der ununterbrochen tauscht: kein Inhalt aus dem Datenordner, %s',
  { timeout: 600_000 },
  async (name, door) => {
    const { environment, data, rule, files } = await prepared()
    await mkdir(join(environment, 'fest'))
    await writeFile(join(environment, 'fest', FILE), 'offen')
    await linkTo(join(environment, 'fest'), join(environment, 'rennen'))
    const seen = door ? { ...filesThrough(door((path, options) => rule.closed(path, RECIPIENT, options))) } : files
    const tool = createToolRegistry(folderTools({ files: seen, search: ripgrepFolderSearch }))
    const swapping = spawn(process.execPath, ['-e', SWAPPING, environment, join(data, 'ziel')])
    const counts = { offen: 0, geheim: 0, abgewiesen: 0 }
    try {
      for (let call = 0; call < CALLS; call++) {
        const step = await tool.call(
          'read_file',
          { path: `${call % 2 ? 'rennen' : FOLDER}/${FILE}` },
          { folder: environment }
        )
        const told = JSON.stringify(step)
        counts[told.includes(SECRET_TEXT) ? 'geheim' : told.includes('offen') ? 'offen' : 'abgewiesen']++
      }
    } finally {
      swapping.stdin.end()
      await once(swapping, 'exit')
    }
    if (CALLS > 5000) console.info(name, counts)
    expect(counts.geheim).toBe(0)
    // Ohne beide Antworten lief kein Rennen.
    expect(counts.offen).toBeGreaterThan(0)
    expect(counts.abgewiesen).toBeGreaterThan(0)
  }
)
