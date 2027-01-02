/**
 * Ereignisse der Tickets aus den Ständen des Boards (erweiterungen/20, ADR 0027): Der Wächter des Boards liest den
 * Basisordner jeder offenen Umgebung neu, sobald sich dort etwas ändert, gleich, wer schrieb: die App, ein Agent, ein
 * Editor oder das „Erste Konzept“. Jeder neue Stand (`board.watch.onSnapshot`) geht hierher; verglichen mit dem
 * vorigen derselben Umgebung entstehen
 *
 * - `ticket.created`: ein Pfad steht neu im Stand;
 * - `ticket.moved`: derselbe Pfad steht in einer anderen Spalte (`columnOf`);
 * - `ticket.changed`: derselbe Pfad, dieselbe Spalte, ein anderer Inhalt (Hash);
 * - `feature.completed`, `epic.completed`: Das letzte offene Ticket darin ist fertig (remote-control/239). Ein Ticket, das
 *   nur aus dem Stand verschwindet, etwa mit seinem Worktree, macht nichts fertig.
 *
 * Verknüpft die App darin nur eine Session (remote-control/238), hat sich am Ticket nichts geändert.
 *
 * Der erste Stand einer Umgebung, ein anderer Basisordner und ein unlesbarer Stand melden nichts, ebenso die Tickets
 * eines Worktrees, der im vorigen Stand noch fehlte: Nach dem Start der App kommen die Worktrees erst mit dem zweiten
 * Stand dazu, und ihre Tickets sind nicht neu (remote-control/130). Beide Stände
 * rechnen die Spalte mit derselben, aktuellen Konfiguration: Eine geänderte Konfiguration verschiebt kein Ticket.
 * Zwei Fenster derselben Umgebung liefern denselben Stand; der zweite meldet nichts mehr. Die Stände einer Umgebung
 * kommen der Reihe nach dran, auch wenn das Lesen der Konfiguration dauert.
 */
import * as v from 'valibot'
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import { columnId, epicId, featureId } from '../../shared/contract/events/ticket'
import { columnOf, isOpenWork } from '../../shared/workflow/board'
import type { Ticket, WorkflowConfig, WorkflowSnapshot } from '../../shared/workflow/model'
import { createSerially } from '../../shared/util/serially'
import type { EventSink } from '../ports/event-sink'
import type { Logger } from '../ports/logger'

/** Was von einem Ticket für den Vergleich zählt. */
type Seen = Pick<Ticket, 'status' | 'stage' | 'hash'>

/** Der zuletzt verglichene Stand einer Umgebung: Basisordner, Worktrees darin und Tickets nach Pfad. */
interface Baseline {
  readonly root: string
  readonly worktrees: ReadonlySet<string>
  readonly tickets: ReadonlyMap<EntryPath, Seen>
}

/** Zwei Stände einer Umgebung; die Spalten beider rechnet dieselbe Konfiguration. */
interface Compared {
  environment: AbsolutePath
  before: Baseline
  after: WorkflowSnapshot
  config: WorkflowConfig
}
/** Das Epic eines Features. */
type EpicOf = ReadonlyMap<string, string | undefined>

interface TicketEventParts {
  events: Pick<EventSink, 'publish'>
  /** Die Konfiguration des Workflows der Umgebung (`workflowConfigOf`). */
  configOf(environmentPath: AbsolutePath): Promise<WorkflowConfig>
  log: Pick<Logger, 'error'>
  /** Schreibungen der App, die nur eine Session verknüpften (`linked-only.ts`). */
  linked?: { has(path: string, before: string, after: string): boolean } | undefined
}

/** Wohin ein Ticket gehört, soweit sich die Kennungen melden lassen. */
function placeOf(feature: string, epic = '') {
  const inFeature = v.safeParse(featureId, feature)
  const inEpic = v.safeParse(epicId, epic)
  return { ...(inFeature.success && { feature: inFeature.output }), ...(inEpic.success && { epic: inEpic.output }) }
}

const asColumn = (id: string) => v.safeParse(columnId, id)

export function createTicketEventSource({ events, configOf, log, linked }: TicketEventParts) {
  const baselines = new Map<AbsolutePath, Baseline>()
  const serially = createSerially()

  /** Meldet, was mit einem Ticket geschah, das schon im vorigen Stand lag. */
  function compareTicket(
    { environment, config }: Compared,
    earlier: Seen,
    ticket: Ticket,
    place: ReturnType<typeof placeOf>
  ): void {
    if (earlier.hash === ticket.hash || linked?.has(ticket.path, earlier.hash, ticket.hash)) return
    const from = asColumn(columnOf(earlier, config))
    const to = asColumn(columnOf(ticket, config))
    if (from.success && to.success && from.output !== to.output)
      events.publish('ticket.moved', { environment, ticket: ticket.path, from: from.output, to: to.output, ...place })
    else events.publish('ticket.changed', { environment, ticket: ticket.path })
  }

  function compareTickets(compared: Compared, epicOf: EpicOf): void {
    const { environment, before, after } = compared
    for (const ticket of after.tickets) {
      if (ticket.worktree !== undefined && !before.worktrees.has(ticket.worktree)) continue
      const earlier = before.tickets.get(ticket.path)
      const place = placeOf(ticket.feature, epicOf.get(ticket.feature))
      if (earlier) compareTicket(compared, earlier, ticket, place)
      else events.publish('ticket.created', { environment, ticket: ticket.path, ...place })
    }
  }

  function publishCompleted({ environment, before, after }: Compared, epicOf: EpicOf): void {
    const finished = (ticket: Ticket): boolean => {
      const earlier = before.tickets.get(ticket.path)
      return !!earlier && isOpenWork(earlier) && !isOpenWork(ticket)
    }
    const doneIn = (keyOf: (ticket: Ticket) => string | undefined): string[] => {
      const open = new Set(after.tickets.filter(isOpenWork).map(keyOf))
      const now = new Set(after.tickets.filter(finished).flatMap((ticket) => keyOf(ticket) || []))
      return [...now].filter((key) => !open.has(key))
    }
    for (const id of doneIn(({ feature }) => feature)) {
      const { feature } = placeOf(id)
      if (feature) events.publish('feature.completed', { environment, feature })
    }
    for (const id of doneIn(({ feature }) => epicOf.get(feature))) {
      const { epic } = placeOf('', id)
      if (epic) events.publish('epic.completed', { environment, epic })
    }
  }

  async function step(environment: AbsolutePath, snapshot: WorkflowSnapshot): Promise<void> {
    if (snapshot.problem) return
    const before = baselines.get(environment)
    const tickets = new Map(snapshot.tickets.map(({ path, status, stage, hash }) => [path, { status, stage, hash }]))
    baselines.set(environment, { root: snapshot.root, worktrees: new Set(snapshot.worktrees), tickets })
    if (!before || before.root !== snapshot.root) return
    try {
      const config = await configOf(environment)
      // Vergessen, während die Konfiguration gelesen wurde: Das Fenster ist zu.
      if (baselines.get(environment)?.tickets !== tickets) return
      const compared = { environment, before, after: snapshot, config }
      const epicOf: EpicOf = new Map(snapshot.features.map(({ id, epic }) => [id, epic]))
      compareTickets(compared, epicOf)
      publishCompleted(compared, epicOf)
    } catch (error) {
      log.error('Ereignisse der Tickets', error)
    }
  }

  return {
    /** Ein neuer Stand des Boards der Umgebung; fertig, wenn er verglichen ist. */
    observe(environment: AbsolutePath, snapshot: WorkflowSnapshot): Promise<void> {
      return serially(environment, () => step(environment, snapshot))
    },
    /** Das letzte Fenster der Umgebung ist zu: Der nächste Stand beginnt neu. */
    forget(environment: AbsolutePath): void {
      baselines.delete(environment)
    }
  }
}
