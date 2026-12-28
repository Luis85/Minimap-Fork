/**
 * Gemeinsame Gedächtnisse und gesperrte Dateien (agenten-zugriff/78): Was sich ein Leser zu einem Stempel gemerkt hat,
 * bekommt niemand, für den der Inhalt der Datei zu ist, auch nicht, wenn der Nutzer sie erst danach sperrt. Die
 * Operationen des Boards laufen dazu alle in der gemeinsamen Probe (`entries.platform.test.ts`), nachdem der Besitzer
 * das Board gelesen hat.
 */
import { cp, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { agentView, RECIPIENT, type PathCaller } from '@src/main/ports/data-folder'
import { createHandoffReader } from '@src/main/studio/handoff-read'
import { createNotesReader } from '@src/main/studio/notes'
import { createAgentBoard, createBoardTickets } from '@src/main/workflow'
import { entryPath } from '@src/shared/brands'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { boardParts } from '@tests/fakes/agent-board'
import { dataFolderWorld, OTHER_CALLERS, type DataFolderWorld } from '@tests/files/data-folder-world'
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
    locked.push('.minimap/studio/')
    expect(await reader.read(world.environment)).toEqual({ notes: [], problems: [] })
    expect(wait).not.toHaveBeenCalled()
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
