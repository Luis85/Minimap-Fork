/**
 * Die Handler von „Mit dem Board arbeiten“ (workflow-board/67). Umgebung ist immer das geprüfte Ziel (`scope`); gelesen und
 * geschrieben wird über den Dienst `board` dieser Umgebung (`EnvironmentServices`, agenten-zugriff/54), denselben Weg wie
 * das Fenster, je Aufrufer ohne Minimaps Datenordner (`AgentBoard`, agenten-zugriff/65). An den Dienst gehen nur eine Spalte oder
 * ein Status, nie eine andere Änderung. In Antworten stehen nur Pfade relativ zur Umgebung.
 */
import type { AbsolutePath } from '../../../shared/brands'
import { agentApiReply } from '../../../shared/agent-api/mcp-face'
import type {
  boardCreateTicket,
  boardMoveTicket,
  boardShow
} from '../../../shared/agent-api/operations/work-with-the-board'
import { columnOf, moveRefusal, openBlockers } from '../../../shared/workflow/board'
import { splitBlockerId, ticketLocation } from '../../../shared/workflow/markdown'
import type { CreateResult, Feature, Ticket, TicketWriteResult, WorkflowSnapshot } from '../../../shared/workflow/model'
import { listedPath } from '../../../shared/workflow/paths'
import type { BoardTickets } from '../../ports/board-tickets'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import { callerScope, type OperationHandler } from '../gate'

export interface BoardHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'board'>>
}

/**
 * Die offenen Blocker je Ticket nach der Regel des Boards (`openBlockers`). Je Blocker bekommt sie nur die Tickets mit
 * dieser Nummer, höchstens zwei: Mehr sieht sie nicht an, und so wächst die Arbeit nicht mit dem Quadrat des Boards.
 */
function blockersIn({ tickets, doneInMain = [] }: WorkflowSnapshot): (ticket: Ticket) => string[] {
  const byNumber = new Map<string, Ticket[]>()
  const keyOf = (feature: string, number: string) => `${feature}/${number}`
  for (const ticket of tickets) {
    const key = keyOf(ticket.feature, ticket.number)
    const same = byNumber.get(key)
    if (!same) byNumber.set(key, [ticket])
    else if (same.length < 2) same.push(ticket)
  }
  return (ticket) =>
    ticket.blockedBy.filter((id) => {
      const { feature = ticket.feature, number } = splitBlockerId(id)
      const candidates = byNumber.get(keyOf(feature, number)) ?? []
      return openBlockers({ ...ticket, blockedBy: [id] }, candidates, doneInMain).length > 0
    })
}

/**
 * Warum nichts angelegt wurde. `root` heißt beim Board auch, dass der Ordner des Features fehlt. Ob es daran liegt, sagt
 * der Stand danach: Ist das Board lesbar, gibt es das Feature nur in einem Worktree, angelegt wird im Hauptordner.
 */
async function creationRefusal(
  result: Exclude<CreateResult, { kind: 'created' }>,
  after: () => Promise<{ snapshot: WorkflowSnapshot }>
) {
  // Führt der Ordner der Tickets hinaus, gibt es das Ziel für den Aufrufer nicht (agenten-zugriff/65).
  if (result.kind === 'failed' && result.reason === 'outside') return 'not-found'
  if (result.kind !== 'invalid') return 'write-failed'
  if (result.reason === 'sunset') return 'feature-sunset'
  if (result.reason !== 'root') return 'write-failed'
  return (await after()).snapshot.problem ? 'board-unavailable' : 'not-found'
}

/** Warum die Datei blieb, wie sie ist; `column` heißt beim Board auch „geschlossen“ und wird im Handler getrennt. */
function moveRefusalOf(result: Exclude<TicketWriteResult, { kind: 'saved' }>) {
  if (result.kind === 'changed') return result.ticket ? 'revision-changed' : 'not-found'
  if (result.kind === 'failed') return result.reason === 'missing' ? 'not-found' : 'write-failed'
  switch (result.reason) {
    case 'outside':
      return 'not-found'
    case 'column':
      return 'column'
    case 'triage':
      return 'in-triage'
    case 'closed':
      return 'ticket-closed'
    case 'sunset':
      return 'feature-sunset'
    // Diese Gründe geben Spalte und Status nicht.
    case 'blocked':
    case 'criteria':
    case 'unsupported':
    case 'gone':
    case 'limit':
      return 'write-failed'
  }
}

/** Was nicht auf dem Board steht: Unlesbares und Weggelassenes, mit `only` nur das dieser Features. */
function missingIn({ unreadable, truncated }: WorkflowSnapshot, only: readonly Feature[] | undefined) {
  return {
    unreadable: only ? unreadable.filter((file) => only.some(({ path }) => file.startsWith(`${path}/`))) : unreadable,
    truncated: {
      features: truncated?.features ?? false,
      ticketsOf: (truncated?.ticketsOf ?? []).filter((id) => !only || only.some((one) => one.id === id))
    }
  }
}

/**
 * Lässt das Board ein Ticket, das es nicht zeigt, wegen einer seiner Grenzen weg? Eine unlesbare Datei steht in
 * `unreadable`. Ein Feature über der Grenze nimmt `board.create` meist gar nicht an; es kann aber erst beim Anlegen
 * darüber rücken oder nur über einen Worktree auf dem Board stehen.
 */
const overLimit = ({ unreadable, truncated }: WorkflowSnapshot, feature: string, path: string): boolean =>
  !!truncated && (truncated.features || truncated.ticketsOf.includes(feature)) && !unreadable.includes(path)

export function boardHandlers({ services }: BoardHandlerParts) {
  const show: OperationHandler<typeof boardShow> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input: { feature } }) =>
      services.use('board', { caller, environment }, async (tickets) => {
        const { config, snapshot, worktreesKnown } = await tickets.read(environment)
        if (snapshot.problem) return { reason: 'board-unavailable' }
        const wanted = (id: string) => feature === undefined || id === feature
        const found = snapshot.features.filter(({ id }) => wanted(id))
        if (feature !== undefined && found.length === 0) return { reason: 'not-found' }
        const blockersOf = blockersIn(snapshot)
        const value = {
          columns: config.columns.map(({ id, title }) => ({ id, title })),
          features: found.map(({ id, title, sunset, autopilot, fastlane }) => {
            return { id, title, sunset, autopilot, fastlane }
          }),
          tickets: snapshot.tickets
            .filter((ticket) => wanted(ticket.feature))
            .map((ticket) => ({
              ticket: ticket.path,
              feature: ticket.feature,
              number: ticket.number,
              title: ticket.title,
              type: ticket.type,
              status: ticket.status,
              column: columnOf(ticket, config),
              blockedBy: ticket.blockedBy,
              openBlockers: blockersOf(ticket),
              revision: ticket.hash
            })),
          ...missingIn(snapshot, feature === undefined ? undefined : found),
          worktreesKnown
        }
        // Die Gesichter wiesen sie genauso ab; hier kommt dazu, womit der Aufrufer weiterkommt.
        if (feature === undefined && agentApiReply({ ok: true, value }).isError)
          return { reason: 'reply-too-large', detail: { path: '/feature', rule: 'required' } }
        return { ok: true, value }
      })
  }
  const create: OperationHandler<typeof boardCreateTicket> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input }) =>
      services.use('board', { caller, environment }, async (tickets) => {
        // Nur in ein Feature des Boards: In einem anderen Ordner (etwa dem der Ideen) sähe das Ticket niemand.
        const { snapshot, worktreesKnown } = await tickets.read(environment)
        if (snapshot.problem) return { reason: 'board-unavailable' }
        if (!snapshot.features.some(({ id }) => id === input.feature)) return { reason: 'not-found' }
        const made = await tickets.create(environment, input)
        const read = () => tickets.read(environment)
        if (made.kind !== 'created') return { reason: await creationRefusal(made, read) }
        const { snapshot: after } = await read()
        const ticket = after.tickets.find(({ path }) => path === made.path)
        const number = ticketLocation(made.path)?.number ?? ''
        const value = { ticket: made.path, feature: input.feature, number, worktreesKnown }
        if (ticket) return { ok: true, value: { ...value, revision: ticket.hash } }
        const over = overLimit(after, input.feature, made.path)
        return { ok: true, value: { ...value, ...(over && { overLimit: true as const }) } }
      })
  }
  /**
   * Der Pfad der Datei, wenn sie auf dem Board steht, genau so geschrieben. Was `board.show` nicht nennt (ein Ordner, der
   * kein Feature ist, ein Ticket über der Grenze, eine andere Schreibweise auf einem Dateisystem ohne Groß und klein),
   * gibt es hier nicht.
   */
  async function onBoard(tickets: BoardTickets, environment: AbsolutePath, named: string) {
    const path = listedPath(named)
    if (path === undefined) return undefined
    const { snapshot, worktreesKnown } = await tickets.read(environment)
    const shown = snapshot.tickets.some((one) => one.path === path) || snapshot.unreadable.includes(path)
    return shown ? { path, worktreesKnown } : undefined
  }
  const move: OperationHandler<typeof boardMoveTicket> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input: { ticket: named, revision, column, status } }) =>
      services.use('board', { caller, environment }, async (tickets) => {
        const found = await onBoard(tickets, environment, named)
        if (!found) return { reason: 'not-found' }
        const { path, worktreesKnown } = found
        const change =
          status === undefined ? { kind: 'stage' as const, stage: column ?? '' } : { kind: 'status' as const, status }
        let declined = false
        const result = await tickets.update(environment, path, revision, change, (ticket) => {
          // Ein abgelehntes Ticket (`wontfix`) nimmt nur der Mensch zurück. Es zählt der Stand, gegen den geschrieben wird.
          declined = status !== undefined && ticket.status === 'wontfix'
          return !declined
        })
        if (declined) return { reason: 'ticket-closed' }
        const config = await tickets.config(environment)
        if (result.kind === 'saved') {
          const { ticket } = result
          const at = columnOf(ticket, config)
          const value = {
            ticket: ticket.path,
            status: ticket.status,
            column: at,
            revision: ticket.hash,
            worktreesKnown
          }
          return { ok: true, value }
        }
        const reason = moveRefusalOf(result)
        if (reason !== 'column') return { reason }
        // Das Board nennt beides `column`; ohne Status am Ticket sagt die Regel, ob es an der Spalte liegt.
        const refused = moveRefusal({ status: '' }, column ?? '', config)
        return { reason: refused === 'column' ? 'column-refused' : 'ticket-closed' }
      })
  }
  return { 'board.show': show, 'board.create-ticket': create, 'board.move-ticket': move } as const
}
