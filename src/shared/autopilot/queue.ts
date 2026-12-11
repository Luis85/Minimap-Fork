/**
 * Welche Tickets der Wächter holt (always-on-agents/02, Spec Q2, Q3, Q9, Q12,
 * Q13, Q24, Q35, Q37): aus Board, Worktrees und Sessions, welche Tickets
 * abholbar, zurückgehalten, beansprucht oder hängengeblieben sind, in der
 * Reihenfolge, in der der Wächter sie holt. Reine Funktion, kein Lesen von
 * Dateien oder Git; der Wächter (always-on-agents/04) gibt den Stand hinein.
 *
 * Die Tickets sind die geltenden Fassungen, wie das Board sie zeigt
 * (`mergeWorktreeSnapshots`, worktree-management/12): Ist ein Ticket in seinem
 * Worktree geändert, kommt seine Spalte von dort (worktree-management Q10).
 *
 * Was gerade startet, sieht die Regel nicht: Zwischen dem Anlegen des
 * Worktrees und dem Schreiben von `stage` und `sessions:` (always-on-agents/03)
 * wäre das Ticket abholbar für denselben Worktree, danach bis zur nächsten
 * Statusabfrage hängengeblieben. Solche Tickets nimmt der Wächter selbst aus.
 */
import { ticketWorktreeAmong } from '../git/worktree-preselect'
import type { WorktreeView } from '../git/worktrees'
import type { Session } from '../session'
import {
  columnOf,
  inTriage,
  isLiveSession,
  isOpenWork,
  isReviewColumn,
  linkedSessions,
  openBlockers,
  sessionLookup
} from '../workflow/board'
import { unlistedEpicIds } from '../workflow/epics'
import type { Feature, Ticket, WorkflowConfig } from '../workflow/model'
import { triggerColumn, type AutopilotConfig, type AutopilotScope, type TriggerColumn } from './config'
import { autopilotEntryOf } from './unattended-start'

/** Eine Session, wie die Regel sie braucht: ob sie lebt, unter welchen IDs, in welchem Worktree. */
type QueueSession = Pick<Session, 'id' | 'status'> &
  Partial<Pick<Session, 'replaces' | 'archived' | 'location' | 'worktree'>>

/** Ein Worktree aus `git worktree list`, wie der Beobachter ihn meldet. */
type QueueWorktree = Pick<WorktreeView, 'path' | 'owner' | 'state'>

export interface QueueInput {
  workflow: WorkflowConfig
  autopilot: Pick<AutopilotConfig, 'trigger' | 'scope'>
  /** Für Epic, Einstellen und Geltungsbereich. */
  features: readonly Pick<Feature, 'id' | 'epic' | 'sunset'>[]
  /** Die geltenden Fassungen aller Tickets, auch außerhalb des Geltungsbereichs (für `Blocked by`). */
  tickets: readonly Ticket[]
  worktrees: readonly QueueWorktree[]
  sessions: readonly QueueSession[]
}

/**
 * Warum ein Ticket in der Auslöserspalte nicht abholbar ist:
 * - `closed`: archiviert, `wontfix` oder geschlossen (ein Start von Hand ginge auch nicht).
 * - `triage`: `needs-triage` oder `needs-info` (Q2).
 * - `human`: `ready-for-human`; das setzt ein Mensch um, nie der Autopilot.
 * - `type`: nicht `task` oder `bug` (Q2), gelesen wie beim Start (`autopilotEntryOf`).
 * - `live`: An ihm oder in seinem Worktree lebt eine Session, auch eine freie (Q2, Q24).
 * - `worktree-missing`: Sein Worktree fehlt, Git führt den Eintrag noch; erst Aufräumen oder Entfernen gibt es frei (Q37).
 * - `blocked`: Ein `Blocked by` ist nicht `resolved` oder fehlt (Q2).
 */
export const HOLD_REASONS = ['closed', 'triage', 'human', 'type', 'live', 'worktree-missing', 'blocked'] as const

export type HoldReason = (typeof HOLD_REASONS)[number]

/** Ein abholbares Ticket; `worktree`: der Ordner seines Worktrees, in dem die neue Session startet (Q24), sonst ohne. */
interface PickableTicket {
  ticket: Ticket
  worktree?: string
}

interface HeldTicket {
  ticket: Ticket
  reason: HoldReason
}

interface WorktreeTicket {
  ticket: Ticket
  worktree: string
}

/**
 * Die Warteschlange, jede Liste in der Reihenfolge von Q9. Jedes Ticket im
 * Geltungsbereich steht in höchstens einer Liste:
 * - `pickable`: holt der Wächter, vorn zuerst.
 * - `held`: in der Auslöserspalte, aber nicht abholbar, mit Grund.
 * - `stuck` (*hängengeblieben*, Q13): mit Worktree, ohne arbeitende Session
 *   (`isWorkingSession`: eine freie wartet nur, etwa nach rotem Check, Q7),
 *   außerhalb von Auslöser- und Prüfspalte, offen. Startet der Wächter nie selbst.
 * - `claimed` (beansprucht, Q12, Q24): die übrigen mit Worktree außerhalb der Auslöserspalte.
 */
export interface AutopilotQueue {
  trigger: TriggerColumn
  pickable: PickableTicket[]
  held: HeldTicket[]
  claimed: WorktreeTicket[]
  stuck: WorktreeTicket[]
}

type FeatureFacts = QueueInput['features'][number]

/** Nach Zeichen, ohne Sprache des Systems: überall dieselbe Reihenfolge. */
const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)

function inScope(feature: FeatureFacts | undefined, id: string, scope: AutopilotScope): boolean {
  if (feature?.sunset) return false
  if (scope.kind === 'all') return true
  return scope.features.includes(id) || (!!feature?.epic && scope.epics.includes(feature.epic))
}

/**
 * Der Rang des Epics eines Features (Q9): die Epics in der Reihenfolge von
 * `workflow.json`, danach die nur über `epic:` bekannten alphabetisch (wie die
 * Epic-Karten, `epicCards`), zuletzt die Features ohne Epic.
 */
function epicRank(features: QueueInput['features'], config: WorkflowConfig): (feature: string) => number {
  const order = [...config.epics.map(({ id }) => id), ...unlistedEpicIds(features, config.epics)]
  const epicOf = new Map(features.map(({ id, epic }) => [id, epic]))
  return (feature) => {
    const at = order.indexOf(epicOf.get(feature) ?? '')
    return at < 0 ? order.length : at
  }
}

/** Epic, dann Feature alphabetisch, dann kleinste Ticketnummer (Q9). */
function byQueueOrder(rank: (feature: string) => number): (a: Ticket, b: Ticket) => number {
  return (a, b) =>
    rank(a.feature) - rank(b.feature) ||
    compare(a.feature, b.feature) ||
    Number(a.number) - Number(b.number) ||
    compare(a.path, b.path)
}

/**
 * Arbeitet die Session noch: Ihr Prozess lebt (`isLiveSession`), und sie ist
 * nicht *frei*; eine eben gefundene ohne Status zählt als arbeitend. Eine freie
 * Session wartet nur (etwa nach rotem Check, Q7): Außerhalb der Auslöserspalte
 * hält sie das Ticket nicht, es ist hängengeblieben (Q13). Auch für „Erneut starten“.
 */
export function isWorkingSession(session: QueueSession): boolean {
  return isLiveSession(session) && session.status !== 'free'
}

type TicketState =
  | { kind: 'pickable'; worktree?: string }
  | { kind: 'held'; reason: HoldReason }
  | { kind: 'claimed' | 'stuck'; worktree: string }
  | undefined

/**
 * `live`: An ihm oder in seinem Worktree lebt eine Session, auch eine freie.
 * `working`: eine davon arbeitet (`isWorkingSession`).
 */
interface Facts {
  input: QueueInput
  column: string | undefined
  worktree: QueueWorktree | undefined
  live: boolean
  working: boolean
}

function holdReason(ticket: Ticket, { input, worktree, live }: Facts): HoldReason | undefined {
  if (!isOpenWork(ticket)) return 'closed'
  if (inTriage(ticket)) return 'triage'
  if (ticket.status === 'ready-for-human') return 'human'
  if (!autopilotEntryOf(ticket.type)) return 'type'
  if (live) return 'live'
  if (worktree?.state?.kind === 'missing') return 'worktree-missing'
  if (openBlockers(ticket, input.tickets).length > 0) return 'blocked'
  return undefined
}

function stateOf(ticket: Ticket, facts: Facts): TicketState {
  const { input, column, worktree, working } = facts
  const at = columnOf(ticket, input.workflow)
  if (column !== undefined && at === column) {
    const reason = holdReason(ticket, facts)
    if (reason) return { kind: 'held', reason }
    return worktree ? { kind: 'pickable', worktree: worktree.path } : { kind: 'pickable' }
  }
  if (!worktree) return undefined
  const stuck = !working && isOpenWork(ticket) && !isReviewColumn(at, input.workflow)
  return { kind: stuck ? 'stuck' : 'claimed', worktree: worktree.path }
}

/** Die Warteschlange des Wächters; siehe `AutopilotQueue`. */
export function autopilotQueue(input: QueueInput): AutopilotQueue {
  const { workflow, autopilot } = input
  const trigger = triggerColumn(autopilot.trigger, workflow)
  const column = trigger.kind === 'none' ? undefined : trigger.column
  const features = new Map(input.features.map((feature) => [feature.id, feature]))
  const find = sessionLookup(input.sessions)

  const queue: AutopilotQueue = { trigger, pickable: [], held: [], claimed: [], stuck: [] }
  const tickets = input.tickets
    .filter((ticket) => inScope(features.get(ticket.feature), ticket.feature, autopilot.scope))
    .sort(byQueueOrder(epicRank(input.features, workflow)))
  for (const ticket of tickets) {
    const worktree = ticketWorktreeAmong(input.worktrees, ticket)
    const around = [
      ...linkedSessions(ticket, find),
      ...(worktree ? input.sessions.filter((session) => session.worktree === worktree.path) : [])
    ]
    const live = around.some(isLiveSession)
    const working = around.some(isWorkingSession)
    const state = stateOf(ticket, { input, column, worktree, live, working })
    if (state?.kind === 'pickable')
      queue.pickable.push(state.worktree ? { ticket, worktree: state.worktree } : { ticket })
    else if (state?.kind === 'held') queue.held.push({ ticket, reason: state.reason })
    else if (state) queue[state.kind].push({ ticket, worktree: state.worktree })
  }
  return queue
}
