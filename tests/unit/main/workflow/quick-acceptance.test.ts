/**
 * Der Dienst „Schnelle Abnahme“ je Umgebung über dem echten Auflöser (workflow-board/75), mit eingereichter Uhr und
 * echten Dateien. Kein Fenster und keine Verbindung kommt vor.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import type { ServiceCaller } from '@src/main/ports/environment-services'
import type { BoardWriteParts } from '@src/main/workflow/board-tickets'
import type { ClientId } from '@src/shared/agent-api/caller'
import { absolutePath, entryPath, type AbsolutePath, type EntryPath } from '@src/shared/brands'
import type { BoardWorktree } from '@src/shared/workflow/worktree-tickets'
import { quickServices, takeBackClock } from '@tests/fakes/quick-acceptance'
import { sid } from '@tests/fakes/session-id'
import { workflowStores } from '@tests/fakes/workflow-profile'
import { environment, put, state, ticketAt, useWorkflowEnvironment } from './workflow.testutil'

useWorkflowEnvironment()

const FIRST = entryPath('.scratch/a/issues/01-ticket.md')
const SECOND = entryPath('.scratch/a/issues/02-ticket.md')
const VERIFY = '---\r\nstage: verify\r\n---\r\n# Titel\r\n\r\n**Status:** ready-for-agent\r\n\r\n- [x] OK\r\n'
const owner: ServiceCaller = { kind: 'owner' }
const text = (path: string, base: string = environment) => readFile(join(base, path), 'utf8')

async function setup(files = environmentFiles) {
  await put(FIRST, VERIFY)
  await put(SECOND, VERIFY)
  const clock = takeBackClock()
  const worktrees: BoardWorktree[] = []
  const open: AbsolutePath[] = [environment]
  const { boardConfig, boardSessions } = workflowStores()
  const board = { state: { ...state, worktreesOf: () => worktrees, sessions: boardSessions } }
  const parts: BoardWriteParts = { board, files, boardConfig }
  const services = quickServices(parts, () => open, clock)
  const accept = async (path = FIRST, caller = owner, allowed = async () => true, seen?: string) => {
    const hash = environmentFiles.hash.sha256OfText(seen ?? (await text(path)))
    const reply = await services.use('quickAcceptance', { caller, environment }, (quick) =>
      quick.accept(path, hash, allowed)
    )
    if ('reason' in reply) throw new Error(reply.reason)
    return reply
  }
  const undo = (token: string, caller = owner, at = environment) =>
    services.use('quickAcceptance', { caller, environment: at }, (quick) => quick.undo(token))
  const close = () => {
    open.length = 0
    services.environmentClosed()
  }
  return { ...{ clock, services, worktrees, boardSessions, open, accept, undo, close } }
}

it('zwei Abnahmen bleiben beide zurücknehmbar, und jedes Token gilt genau einmal', async () => {
  const { accept, undo, clock } = await setup()
  const first = await accept(FIRST)
  clock.advance(5_000)
  const second = await accept(SECOND)
  expect(await undo(first.token)).toMatchObject({ ticket: { path: FIRST, status: 'ready-for-agent' } })
  expect(await undo(first.token)).toEqual({ reason: 'expired' })
  expect(await undo(second.token)).toMatchObject({ ticket: { path: SECOND, status: 'ready-for-agent' } })
  expect([await text(FIRST), await text(SECOND)]).toEqual([VERIFY, VERIFY])
})

it('zwei gleichzeitige Rücknahmen mit demselben Token ergeben genau einen Erfolg', async () => {
  const { accept, undo } = await setup()
  const { token } = await accept()
  const answers = await Promise.all([undo(token), undo(token)])
  expect(answers.filter((answer) => 'ticket' in answer)).toHaveLength(1)
  expect(answers).toContainEqual({ reason: 'expired' })
  expect(await text(FIRST)).toBe(VERIFY)
})

it.each([14_999, 15_000])('die Frist zählt ab der Abnahme: nach %i ms', async (ms) => {
  const { accept, undo, clock } = await setup()
  // Die Prüfung vor dem Schreiben kostet nichts von der Frist.
  const { token, expiresAt } = await accept(FIRST, owner, async () => {
    clock.advance(60_000)
    return true
  })
  expect(expiresAt).toBe(clock.now() + 15_000)
  clock.advance(ms)
  expect(clock.pending()).toBe(ms < 15_000 ? 1 : 0)
  const answer = await undo(token)
  if (ms < 15_000) expect(answer).toHaveProperty('ticket')
  else expect(answer).toEqual({ reason: 'expired' })
  expect((await text(FIRST)) === VERIFY).toBe(ms < 15_000)
})

it('unbekanntes Token und andere Umgebung: `expired`, und das Token bleibt gültig', async () => {
  const { accept, undo, open } = await setup()
  const other = absolutePath(join(environment, '..', 'andere'))
  open.push(other)
  const { token } = await accept()
  expect(await undo('unbekannt')).toEqual({ reason: 'expired' })
  expect(await undo(token, owner, other)).toEqual({ reason: 'expired' })
  expect(await undo(token)).toHaveProperty('ticket')
})

it('das Token gilt für jeden Aufrufer, der es kennt, gleich wer abnahm (workflow-board/82)', async () => {
  const { accept, undo } = await setup()
  const external = (name: string): ServiceCaller =>
    ({ kind: 'external', client: name as ClientId, connection: '1', environment }) as ServiceCaller
  const callers = [owner, external('a'), external('b'), { kind: 'minimap-agent' }, { kind: 'plugin', id: 'uhr' }]
  for (const caller of callers as ServiceCaller[]) {
    const { token } = await accept()
    expect(await undo(token, caller), caller.kind).toHaveProperty('ticket')
    expect(await text(FIRST)).toBe(VERIFY)
  }
})

it('hat sich das Ticket geändert, bleibt die Änderung', async () => {
  const { accept, undo } = await setup()
  const { token } = await accept()
  const accepted = await text(FIRST)
  await put(FIRST, `${accepted}\r\nFremde Zeile\r\n`)
  expect(await undo(token)).toEqual({ reason: 'changed' })
  expect(await text(FIRST)).toBe(`${accepted}\r\nFremde Zeile\r\n`)
})

it('ändert es jemand erst nach der Prüfung der Fassung, bleibt auch das stehen: geprüft wird beim Schreiben', async () => {
  const foreign: { text?: string } = {}
  const update = (async (base: AbsolutePath, path: EntryPath, ...rest: [never, never]) => {
    if (foreign.text !== undefined) await put(path, foreign.text)
    return environmentFiles.update(base, path, ...rest)
  }) as typeof environmentFiles.update
  const { accept, undo } = await setup({ ...environmentFiles, update })
  const { token } = await accept()
  foreign.text = '# Fremde Fassung'
  expect(await undo(token)).toEqual({ reason: 'changed' })
  expect(await text(FIRST)).toBe('# Fremde Fassung')
})

it('läuft die Frist erst beim Schreiben ab, bleibt die Abnahme stehen', async () => {
  let late = false
  const update = (async (base: AbsolutePath, path: EntryPath, ...rest: [never, never]) => {
    if (late) clock.advance(15_000)
    return environmentFiles.update(base, path, ...rest)
  }) as typeof environmentFiles.update
  const { accept, undo, clock } = await setup({ ...environmentFiles, update })
  const { token } = await accept()
  const accepted = await text(FIRST)
  late = true
  expect(await undo(token)).toEqual({ reason: 'expired' })
  expect(await text(FIRST)).toBe(accepted)
})

it('gilt inzwischen die Fassung eines Worktrees, bleiben beide Fassungen stehen', async () => {
  const { accept, undo, worktrees } = await setup()
  const { token } = await accept()
  const accepted = await text(FIRST)
  const tree = `${environment}-baum`
  await mkdir(dirname(join(tree, FIRST)), { recursive: true })
  await writeFile(join(tree, FIRST), '# Fassung im Baum')
  worktrees.push({ path: tree, owner: { kind: 'feature', feature: 'a' }, changed: [FIRST], committed: [] })
  expect(await undo(token)).toEqual({ reason: 'changed' })
  expect([await text(FIRST), await text(FIRST, tree)]).toEqual([accepted, '# Fassung im Baum'])
})

it('galt bei der Abnahme die Fassung eines Worktrees, der inzwischen im Hauptordner aufging, bleibt der stehen', async () => {
  const { accept, undo, worktrees } = await setup()
  const tree = `${environment}-baum`
  await mkdir(dirname(join(tree, FIRST)), { recursive: true })
  await writeFile(join(tree, FIRST), VERIFY)
  await put(FIRST, '# Noch nicht bereit')
  worktrees.push({ path: tree, owner: { kind: 'feature', feature: 'a' }, changed: [FIRST], committed: [] })
  const { token, ticket } = await accept(FIRST, owner, undefined, VERIFY)
  expect(ticket.worktree).toBe(tree)
  const accepted = await text(FIRST, tree)
  // Gemergt: Der Hauptordner hat jetzt genau den Text nach der Abnahme, die Prüfsumme passt also.
  worktrees.length = 0
  await put(FIRST, accepted)
  expect(await undo(token)).toEqual({ reason: 'changed' })
  expect([await text(FIRST), await text(FIRST, tree)]).toEqual([accepted, accepted])
})

it('die Antwort der Abnahme nennt das Ticket danach, nie den Text davor', async () => {
  const { accept } = await setup()
  const reply = await accept()
  expect(Object.keys(reply).sort()).toEqual(['expiresAt', 'ticket', 'token'])
  expect(reply.ticket.status).toBe('resolved')
  expect(reply.ticket).toEqual(await ticketAt(FIRST))
  expect(JSON.stringify(reply)).not.toContain('**Status:** ready-for-agent')
})

it.each(['Hauptordner', 'Worktree'])(
  'Abnahme und Rücknahme nennen auch, was nur dieser Rechner verknüpft hat: Ticket im %s (workflow-board/103)',
  async (place) => {
    const { accept, undo, worktrees, boardSessions } = await setup()
    const tree = `${environment}-baum`
    if (place === 'Worktree') {
      await mkdir(dirname(join(tree, FIRST)), { recursive: true })
      await writeFile(join(tree, FIRST), VERIFY)
      await put(FIRST, '# Noch nicht bereit')
      worktrees.push({ path: tree, owner: { kind: 'feature', feature: 'a' }, changed: [FIRST], committed: [] })
    }
    const row = { kind: 'ticket', id: 'a/01', title: 'Titel' } as const
    boardSessions.link(environment, [
      { ...row, session: sid('s1') },
      { ...row, session: sid('s2'), linked: true }
    ])
    const links = { sessions: ['s1', 's2'], onlyLinked: ['s2'], ...(place === 'Worktree' && { worktree: tree }) }
    const { token, ticket } = await accept(FIRST, owner, undefined, VERIFY)
    expect(ticket).toMatchObject(links)
    expect(await undo(token)).toMatchObject({ ticket: { status: 'ready-for-agent', ...links } })
  }
)

it('mit der Umgebung enden Token und Vorzustand; wieder geöffnet gilt das Token nicht mehr', async () => {
  const { accept, undo, close, open, clock } = await setup()
  const { token } = await accept()
  expect(clock.pending()).toBe(1)
  close()
  expect(clock.pending()).toBe(0)
  open.push(environment)
  expect(await undo(token)).toEqual({ reason: 'expired' })
})

it('schließt die Umgebung während der Abnahme, schreibt sie zu Ende und hält nichts', async () => {
  const { accept, undo, close, clock } = await setup()
  const { token, ticket } = await accept(FIRST, owner, async () => {
    close()
    return true
  })
  expect(ticket.status).toBe('resolved')
  expect(clock.pending()).toBe(0)
  expect(await undo(token)).toEqual({ reason: 'expired' })
})

it('ist die Umgebung nicht offen, gilt das Token nur für den laufenden Aufruf', async () => {
  const { accept, undo, close, clock } = await setup()
  close()
  const { token } = await accept()
  expect(clock.pending()).toBe(0)
  expect(await undo(token)).toEqual({ reason: 'expired' })
  expect(await text(FIRST)).toContain('resolved')
})

it('weder Port noch Dienst noch die Prüfung davor kennen Fenster oder Verbindung', async () => {
  const files = ['quick-accept', 'take-backs', 'quick-check', 'review-threads', 'return-sources', 'review-parts']
  const paths = ['src/main/ports/quick-acceptance.ts', ...files.map((name) => `src/main/workflow/${name}.ts`)]
  for (const path of paths) {
    const code = await readFile(join(process.cwd(), path), 'utf8')
    expect(code, path).not.toMatch(/\b(Window)?Connection\b|WindowRegistry|connection-scope/)
  }
})
