/**
 * Gemeinsame Gedächtnisse und gesperrte Dateien (agenten-zugriff/78): Was sich ein Leser zu einem Stempel gemerkt hat,
 * bekommt niemand, für den der Inhalt der Datei zu ist, auch nicht, wenn der Nutzer sie erst danach sperrt. Die
 * Operationen des Boards laufen dazu alle in der gemeinsamen Probe (`entries.platform.test.ts`), nachdem der Besitzer
 * das Board gelesen hat.
 */
import { cp, mkdir, realpath } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { agentView, RECIPIENT, type PathCaller } from '@src/main/ports/data-folder'
import { createHandoffReader } from '@src/main/studio/handoff-read'
import { createNotesReader, isShutNote } from '@src/main/studio/notes'
import { createAgentBoard, createBoardTickets } from '@src/main/workflow'
import { absolutePath, childEntry, entryPath, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '@src/shared/brands'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { boardParts } from '@tests/fakes/agent-board'
import { dataFolderWorld, linkTo, OTHER_CALLERS, type DataFolderWorld } from '@tests/files/data-folder-world'
import { documentWords } from '@tests/support/studio-document'

const SECRET = 'GEHEIM-4f1b'
const ticket = (title: string) => `# ${title}\n\n**Type:** task\n\n**Status:** ready-for-agent\n`
const LOCKED = '.scratch/privat/issues/01-a.md'
const OPEN = '.scratch/offen/issues/01-b.md'
const COPY = '.claude/worktrees/w'

let world: DataFolderWorld
/** Was der Nutzer zusätzlich gesperrt hat; der Test ändert es im Lauf. */
let locked: string[]

beforeEach(async () => {
  locked = []
  world = await dataFolderWorld(
    'above',
    {},
    {
      credentials: locked,
      beside: {
        [LOCKED]: ticket(`01: ${SECRET}`),
        '.scratch/privat/spec.md': `# ${SECRET}\n`,
        [OPEN]: ticket('01: B'),
        [`${COPY}/.git`]: 'gitdir: x',
        [`${COPY}/.scratch/privat/issues/02-c.md`]: ticket(`02: ${SECRET}`)
      }
    }
  )
  // Eben geschriebene Dateien haben keinen Stempel (`STAMP_SETTLE_MS`), und ohne ihn greift kein Gedächtnis.
  const now = Date.now
  vi.spyOn(Date, 'now').mockImplementation(() => now() + 60_000)
})
afterEach(async () => {
  vi.restoreAllMocks()
  await world.dispose()
})

describe.each(OTHER_CALLERS)('Auflistung für %s', (kind) => {
  it('nennt eine gesperrte Datei ohne Stempel, sofort nach der Änderung der Liste; andere behalten ihn', async () => {
    const files = agentView(world.files, world.caller(kind))
    const stamps = async (folder: string) => {
      const listed = await files.list(world.environment, entryPath(...folder.split('/')), { stamps: true })
      if ('reason' in listed) throw new Error(listed.reason)
      return listed.map(({ name, stamp }) => [name, stamp !== undefined])
    }
    expect(await stamps('.scratch/privat/issues')).toEqual([['01-a.md', true]])
    for (const rule of ['.scratch/privat/', '01-a.md']) {
      locked.splice(0, locked.length, rule)
      expect(await stamps('.scratch/privat/issues'), rule).toEqual([['01-a.md', false]])
      expect(await stamps('.scratch/offen/issues'), rule).toEqual([['01-b.md', true]])
    }
    locked.length = 0
    expect(await stamps('.scratch/privat/issues')).toEqual([['01-a.md', true]])
  })
})

type Listed = Extract<Awaited<ReturnType<DataFolderWorld['files']['list']>>, readonly unknown[]>[number]

/** Ein Ordner oder ein Verweis auf einen Ordner im selben Projekt. */
const leadsToFolder = ({ kind, link }: Listed) =>
  kind === 'folder' || (typeof link === 'object' && link.kind === 'folder' && link.where === 'inside')

/** Alle Ordner und gewöhnlichen Dateien unter `folder`, auch hinter Verweisen auf Ordner darin. */
async function everything(files: DataFolderWorld['files'], root: AbsolutePath, folder = ROOT_ENTRY) {
  const listed = await files.list(root, folder, { stamps: true, links: true })
  const found: { folder: EntryPath; name: string; stamped: boolean }[] = []
  if ('reason' in listed) return found
  for (const entry of listed) {
    const { name, kind, stamp } = entry
    if (kind === 'file') found.push({ folder, name, stamped: stamp !== undefined })
    const below = leadsToFolder(entry) && folder.split('/').length < 6 ? childEntry(folder, name) : undefined
    if (below) found.push(...(await everything(files, root, below)))
  }
  return found
}

it.each([
  ['nur Namen', ['*.geheim', '01-a.md']],
  ['ein Ordner', ['.scratch/privat/']],
  ['ein Ordner unter seinem Verweisnamen', ['verweis/']],
  ['ein Ordner, den ein Verweis meint', ['.scratch/privat/', 'verweis/issues/02-c.md']],
  ['ein Pfad mit Stern', ['.scratch/*/issues/01-*.md']],
  ['ein Ordner tief darin', ['issues/']],
  ['der Worktree', ['.claude/worktrees/']]
])('%s: Einen Stempel hat genau, was sich auch lesen lässt, ab jedem geöffneten Ordner', async (_name, rules) => {
  const { environment: home, caller, rule } = world
  await linkTo(join(home, '.scratch/privat'), join(home, 'verweis'))
  await linkTo(join(home, COPY), join(home, '.scratch/baum'))
  // Ein Ordner, der selbst ein Repository ist, zählt ab sich selbst.
  await cp(join(home, '.scratch'), join(home, 'paket/.scratch'), { recursive: true, verbatimSymlinks: true })
  await mkdir(join(home, 'paket/.git'))
  locked.push(...rules)
  const files = agentView(world.files, caller('external'))
  const kinds = new Set<boolean>()
  for (const opened of ['', '.scratch', '.scratch/privat', '.scratch/privat/issues', COPY, 'paket']) {
    const root = absolutePath(join(home, opened))
    const found = await everything(files, root)
    expect(found.length, opened).toBeGreaterThan(0)
    for (const { folder, name, stamped } of found) {
      const read = await files.readText(root, childEntry(folder, name)!)
      const where = `${opened}: ${folder}/${name}`
      expect(stamped, where).toBe('text' in read)
      kinds.add(stamped)
      // Dasselbe ohne offenen Griff, wie unter macOS und Windows gefragt wird.
      const real = await realpath(join(root, folder))
      const projects = [root]
      const [one, each] = [
        await rule.credentialsIn(real, caller('external'), { follow: false, projects }),
        join(real, name)
      ]
      const single = await rule.credentials(each, caller('external'), { follow: false, projects })
      expect(await one(name), where).toBe(single)
    }
  }
  expect(kinds).toEqual(new Set([true, false]))
})

it('der Besitzer bekommt jeden Stempel', async () => {
  locked.push('.scratch/privat/')
  const owner: PathCaller = { kind: 'owner' }
  const folder = entryPath('.scratch', 'privat', 'issues')
  const listed = await agentView(world.files, owner).list(world.environment, folder, { stamps: true })
  expect(listed).toEqual([{ name: '01-a.md', kind: 'file', stamp: expect.any(String) }])
})

it('das Board vergisst für den Agenten, was der Nutzer sperrt, auch im Worktree, und für den Besitzer nichts', async () => {
  const view: ViewWithChanges = {
    ...{ path: join(world.environment, COPY), owner: { kind: 'feature', feature: 'privat' } },
    ...{ branch: null, base: null, state: null, since: 0 }
  }
  const parts = boardParts(world.files, [], [view])
  const [owner, agent] = [createBoardTickets(parts), createAgentBoard(parts)(RECIPIENT)]
  const titles = async (board: typeof owner) => {
    const { snapshot } = await board.read(world.environment)
    return { all: JSON.stringify(snapshot), tickets: snapshot.tickets.map(({ path }) => path) }
  }
  const everything = await titles(owner)
  expect(everything.tickets).toEqual(expect.arrayContaining([LOCKED, OPEN, '.scratch/privat/issues/02-c.md']))
  // Vor dem Sperren sieht auch der Agent alles, und sein Lesen füllt dasselbe Gedächtnis.
  expect((await titles(agent)).all).toContain(SECRET)
  locked.push('.scratch/privat/')
  for (let round = 0; round < 2; round++) {
    const shown = await titles(agent)
    expect(shown.all).not.toContain(SECRET)
    expect(shown.tickets).toEqual([OPEN])
    expect(await titles(owner)).toEqual(everything)
  }
  locked.length = 0
  expect(await titles(agent)).toEqual(everything)
})

describe('Studio: der zuletzt gelesene Stand hilft nur, wenn eine Datei gerade nicht lesbar ist', () => {
  const NOTE = 'an-01m9j631vryj1tbam6'
  const TASK = 'ho-01m9j8wh4r6m9wcn36'
  const wait = vi.fn(async () => {})

  /** Legt das Beispiel `file` in die Umgebung. */
  async function example(file: string): Promise<void> {
    const to = join(world.environment, '.minimap', file)
    await mkdir(join(to, '..'), { recursive: true })
    await cp(join(__dirname, '../../../../fixtures/design-studio', file), to)
  }

  it('eine gesperrte Rückmeldung fehlt ohne weiteren Versuch', async () => {
    await example(`studio/notes/${NOTE}.md`)
    const reader = createNotesReader({ files: agentView(world.files), wait })
    expect((await reader.read(world.environment)).notes).toMatchObject([{ id: NOTE }])
    const isShut = (id: string) => isShutNote(agentView(world.files), world.environment, id)
    // Eine gelöschte ist nicht gesperrt.
    for (const id of [NOTE, 'an-01m9j6fccr5vx1ywcy']) expect(await isShut(id)).toBe(false)
    locked.push('.minimap/studio/')
    expect(await reader.read(world.environment)).toEqual({ notes: [], problems: [] })
    expect(wait).not.toHaveBeenCalled()
    expect(await isShut(NOTE)).toBe(true)
  })

  it('ein gesperrter Auftrag gilt als nicht vorhanden', async () => {
    await example(`studio/handoffs/${TASK}.md`)
    const words = () => [documentWords('de')]
    const reader = createHandoffReader({ files: agentView(world.files), words, wait })
    const read = () => reader.read([TASK], [world.environment])
    expect((await read())[0]?.frozen).not.toEqual([])
    locked.push('.minimap/studio/')
    expect(await read()).toEqual([{ id: TASK, frozen: [], problem: 'missing' }])
  })
})
