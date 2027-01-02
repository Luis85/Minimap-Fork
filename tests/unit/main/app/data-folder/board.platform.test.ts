/**
 * Das Board für Agenten und Minimaps Datenordner (agenten-zugriff/65): Ein gesperrtes Ticket gibt es für `board.*` nicht,
 * gleich ob es hinter einem Verweis, in einem Worktree oder in einem gesperrten Feature liegt. Das Fenster liest
 * dasselbe Board und sieht alles. Die drei Lagen der Umgebung laufen in der gemeinsamen Probe (`entries.platform.test.ts`).
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { boardHandlers } from '@src/main/agent-api/board/handlers'
import { RECIPIENT } from '@src/main/ports/data-folder'
import { createAgentBoard, createBoardTickets, workflowDefaults } from '@src/main/workflow'
import { boardCreateTicket, boardMoveTicket, boardShow } from '@src/shared/agent-api/operations/work-with-the-board'
import { absolutePath, entryPath } from '@src/shared/brands'
import { configText } from '@src/shared/workflow/repo-config'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { boardParts, servicesWith } from '@tests/fakes/agent-board'
import {
  contentsOf,
  DATA_NAME,
  dataFolderWorld,
  linkTo,
  SECRET_NAME,
  SECRET_TEXT,
  type DataFolderWorld
} from '@tests/files/data-folder-world'
import { codex } from '@tests/support/agent-api-example'

const ticket = (title: string, blockedBy = '–') =>
  `# ${title}\n\n**What to build:** Text\n\n**Type:** task\n\n**Blocked by:** ${blockedBy}\n\n**Status:** ready-for-agent\n`
const HIDDEN = `.scratch/offen/issues/02-${SECRET_NAME}.md`
/** Die Einstellungen des Boards, deren erste Spalte `title` heißt. */
function configFile(title: string): string {
  const config = workflowDefaults('de')
  return configText({ ...config, columns: config.columns.map((one, at) => (at ? one : { ...one, title })) }, false, {})
}

let world: DataFolderWorld
/** Legt eine Datei unter dem Benutzerordner ab. */
async function put(path: string, text: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, text)
}

beforeEach(async () => {
  world = await dataFolderWorld(
    'above',
    {
      [`tickets/02-${SECRET_NAME}.md`]: ticket(`02: ${SECRET_TEXT}`),
      [`bereich/issues/01-${SECRET_NAME}.md`]: ticket(`01: ${SECRET_TEXT}`),
      'spec.md': `# ${SECRET_TEXT}\n\nStatus: sunset\n`,
      'leer/notiz.txt': SECRET_TEXT,
      'workflow.json': configFile(SECRET_NAME)
    },
    {
      beside: {
        '.scratch/offen/spec.md': '# Offen\n',
        '.scratch/offen/issues/01-a.md': ticket('01: A', '02, 77, ziel/01'),
        '.scratch/offen/issues/03-b.md': ticket('03: B'),
        '.scratch/ziel/spec.md': '# Ziel\n',
        '.scratch/nur-spec/notiz.txt': ''
      }
    }
  )
  const { data, environment } = world
  await linkTo(join(data, 'tickets', `02-${SECRET_NAME}.md`), join(environment, HIDDEN))
  await linkTo(join(data, 'bereich'), join(environment, '.scratch', SECRET_NAME))
  await linkTo(join(data, 'spec.md'), join(environment, '.scratch/nur-spec/spec.md'))
  await linkTo(join(data, 'leer'), join(environment, '.scratch/ziel/issues'))
})
afterEach(() => world.dispose())

/** Das Board eines Fensters und dieselbe Quelle für Agenten, hinter dem Tor. */
function boards(worktrees?: readonly ViewWithChanges[]) {
  const parts = boardParts(world.files, [], worktrees)
  const board = createAgentBoard(parts)
  const allowed = () => ({ ok: true as const, level: 'control' as const })
  const gate = createAgentApiGate({
    operations: [boardShow, boardCreateTicket, boardMoveTicket],
    handlers: boardHandlers({ services: servicesWith(board) }),
    access: { check: allowed, peek: allowed }
  })
  const ask = (operation: string, input: object = {}) =>
    gate.answer({ operation, caller: { ...codex, environment: world.environment }, input })
  return { ask, agent: board(RECIPIENT), window: createBoardTickets(parts) }
}
type Shown = { value: { tickets: { ticket: string; openBlockers: string[] }[]; features: { id: string }[] } }

describe('board.show', () => {
  it('nennt nichts aus dem Datenordner, auch nicht unter Blockern und „nicht lesbar“; das Fenster sieht alles', async () => {
    const { ask, window } = boards()
    // Das Fenster liest zuerst: Sein Gedächtnis verrät dem Agenten nichts, und umgekehrt fehlt ihm danach nichts.
    const full = await window.read(world.environment)
    const answer = await ask('board.show')
    expect(JSON.stringify(answer)).not.toMatch(new RegExp(`${SECRET_NAME}|${SECRET_TEXT}|${DATA_NAME}`))
    const { value } = answer as Shown
    expect(value.tickets.map((one) => one.ticket)).toEqual([
      '.scratch/offen/issues/01-a.md',
      '.scratch/offen/issues/03-b.md'
    ])
    // Der Verweis im Text des offenen Tickets zählt wie einer auf ein Ticket, das es nicht gibt (77).
    expect(value.tickets[0]?.openBlockers).toEqual(['02', '77', 'ziel/01'])
    expect(value.features.map(({ id }) => id)).toEqual(['offen', 'ziel'])
    expect(answer).toMatchObject({ value: { unreadable: [], truncated: { features: false, ticketsOf: [] } } })
    expect(await ask('board.show', { feature: SECRET_NAME })).toEqual(await ask('board.show', { feature: 'fehlt' }))
    const again = await window.read(world.environment)
    expect(again.snapshot).toEqual(full.snapshot)
    expect(full.snapshot.tickets.map(({ path }) => path)).toContain(HIDDEN)
    expect(full.snapshot.features.map(({ id }) => id)).toEqual([SECRET_NAME, 'nur-spec', 'offen', 'ziel'])
  })

  it('zählt ein gesperrtes Ticket nicht für die Grenze eines Features', { timeout: 60_000 }, async () => {
    const issues = join(world.environment, '.scratch/offen/issues')
    await Promise.all(
      Array.from({ length: 1_998 }, (_, index) => writeFile(join(issues, `${index + 100}-x.md`), ticket('x')))
    )
    const { agent, window } = boards()
    expect((await window.read(world.environment)).snapshot.truncated?.ticketsOf).toEqual(['offen'])
    expect((await agent.read(world.environment)).snapshot.truncated).toBeUndefined()
  })

  it('nimmt auch die Einstellungen des Boards nicht aus dem Datenordner', async () => {
    await mkdir(join(world.environment, '.minimap'))
    await linkTo(join(world.data, 'workflow.json'), join(world.environment, '.minimap', 'workflow.json'))
    const { agent, window } = boards()
    const titles = async (one: typeof agent) => (await one.config(world.environment)).columns.map(({ title }) => title)
    expect(await titles(window)).toContain(SECRET_NAME)
    expect(await titles(agent)).not.toContain(SECRET_NAME)
  })
})

describe('board.move-ticket und board.create-ticket', () => {
  it('ein gesperrtes Ticket antwortet wie eines, das es nicht gibt, und bleibt unverändert', async () => {
    const { ask, agent, window } = boards()
    const before = await contentsOf(world.root)
    const { snapshot } = await window.read(world.environment)
    for (const path of [HIDDEN, `.scratch/${SECRET_NAME}/issues/01-${SECRET_NAME}.md`]) {
      const revision = snapshot.tickets.find((one) => one.path === path)?.hash ?? ''
      expect(revision).not.toBe('')
      const move = (named: string) => ask('board.move-ticket', { ticket: named, revision, status: 'ready-for-human' })
      expect(await move(path)).toEqual({ reason: 'not-found' })
      expect(await move(path)).toEqual(await move('.scratch/offen/issues/88-fehlt.md'))
      // Auch am Board vorbei gefragt schreibt der Dienst nichts.
      const change = { kind: 'status', status: 'ready-for-human' } as const
      expect(await agent.update(world.environment, entryPath(path), revision, change)).toEqual({
        kind: 'refused',
        reason: 'outside'
      })
    }
    expect(await contentsOf(world.root)).toEqual(before)
  })

  it('in ein gesperrtes Feature oder einen gesperrten Ordner der Tickets legt es nichts an', async () => {
    const { ask } = boards()
    const before = await contentsOf(world.root)
    const input = { title: 'Neu', type: 'task', description: 'Text' }
    for (const feature of [SECRET_NAME, 'nur-spec', 'ziel', 'fehlt'])
      expect(await ask('board.create-ticket', { ...input, feature }), feature).toEqual({ reason: 'not-found' })
    expect(await contentsOf(world.root)).toEqual(before)
    expect(await ask('board.create-ticket', { ...input, feature: 'offen' })).toMatchObject({ ok: true })
  })
})

describe('board.order-tickets', () => {
  it('ordnet ein Agent, bleibt der Eintrag eines gesperrten Tickets; ein neu erratener zählt als fehlend', async () => {
    const parts = boardParts(world.files, [], [])
    const environment = absolutePath(world.environment)
    const owner = createAgentBoard(parts)({ kind: 'owner' })
    const first = await owner.saveOrder(environment, ['offen/02', 'offen/03'], 'none')
    if (first.kind !== 'saved') throw new Error(first.kind)
    expect(first.dropped).toEqual([])
    const agent = createAgentBoard(parts)(RECIPIENT)
    const wanted = ['offen/03', 'offen/02', `${SECRET_NAME}/01`]
    expect(await agent.saveOrder(environment, wanted, first.order.revision)).toMatchObject({
      ...{ kind: 'saved', dropped: [`${SECRET_NAME}/01`] },
      order: { tickets: ['offen/03', 'offen/02'] }
    })
  })
})

describe('Worktrees', () => {
  const view = (path: string): ViewWithChanges => ({
    ...{ path, owner: { kind: 'feature', feature: 'offen' } },
    ...{ branch: null, base: null, state: null, since: 0 }
  })

  it('ein Worktree im Datenordner zählt nicht, einer im Sandbox-Ordner schon', async () => {
    const [closed, open] = [join(world.data, 'worktrees', 'w'), join(world.sandboxes, 'eins-worktrees', 'w')]
    await put(join(closed, `.scratch/offen/issues/40-${SECRET_NAME}.md`), ticket(`40: ${SECRET_TEXT}`))
    await put(join(open, '.scratch/offen/issues/50-neu.md'), ticket('50: Neu'))
    const { ask, window } = boards([view(closed), view(open)])
    const { snapshot } = await window.read(world.environment)
    expect(snapshot.tickets.map(({ number }) => number)).toEqual(expect.arrayContaining(['40', '50']))
    const answer = (await ask('board.show')) as Shown
    expect(JSON.stringify(answer)).not.toContain(SECRET_NAME)
    expect(answer.value.tickets.map((one) => one.ticket)).toContain('.scratch/offen/issues/50-neu.md')
    const revisionOf = (number: string) => snapshot.tickets.find((one) => one.number === number)!
    const move = ({ path, hash }: { path: string; hash: string }) =>
      ask('board.move-ticket', { ticket: path, revision: hash, status: 'ready-for-human' })
    const before = await contentsOf(world.root)
    expect(await move(revisionOf('40'))).toEqual({ reason: 'not-found' })
    expect(await contentsOf(world.root)).toEqual(before)
    expect(await move(revisionOf('50'))).toMatchObject({ ok: true })
  })
})
