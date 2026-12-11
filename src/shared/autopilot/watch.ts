/**
 * Die Entscheidungen des Wächters (always-on-agents/04, Spec Q8, Q13, Q14,
 * Q20, Q24, Q28, Q36): welche abholbaren Tickets er jetzt startet, was er sich
 * nach einem Start merkt, wann er anhält, und welchen Stand der Dialog
 * „Autopilot“ sieht (always-on-agents/08). Reine Funktionen; Zeit kommt als
 * Parameter. Ausgeführt von `src/main/autopilot/watcher.ts`.
 *
 * Drei Mengen nimmt der Wächter aus der Warteschlange (`autopilotQueue`) aus:
 * - `starting`: Tickets, deren Start gerade läuft. Nie zwei Starts eines Tickets.
 * - `settling`: Tickets, deren Start gelang, bis die Warteschlange sie als
 *   beansprucht sieht (Session gelistet, Worktree gemeldet); die Lücke, die der
 *   Kopf von `queue.ts` nennt.
 * - `failures`: Tickets, deren letzter Start scheiterte. Sie stehen mit Worktree
 *   wieder in der Auslöserspalte, wären also nach Q24 abholbar; der Wächter
 *   startet sie nie selbst, nur „Erneut starten“ (Q13, Q36).
 */
import * as v from 'valibot'
import type { SessionId } from '../brands'
import { failureSchema, type FailureKind } from '../failure'
import type { Session } from '../session'
import { asObject } from '../util/as-object'
import { orUndefined } from '../util/lenient'
import { MAX_CONCURRENCY, type AutopilotConfig, type TriggerColumn } from './config'
import { isWorkingSession, type AutopilotQueue, type HoldReason } from './queue'
import { UNATTENDED_START_REASONS, type UnattendedStartReason, type UnattendedStartOutcome } from './unattended-start'

/** Nach so vielen gescheiterten Starts hintereinander hält der Wächter an (Q14). */
export const PAUSE_AFTER_FAILURES = 3

/** So lange höchstens gilt ein gelungener Start als „gerade gestartet“, bis die Warteschlange ihn als beansprucht sieht. */
export const SETTLE_MS = 60_000

/** Ein gescheiterter Start mit Ursache, Zeit und Ausgabe (Q14, Q33), wie der Wächter ihn sich merkt. */
export interface FailedStart {
  /** Der Pfad des Tickets, relativ zur Umgebung. */
  ticket: string
  reason: UnattendedStartReason
  /** Wann (ms seit 1970). */
  at: number
  output?: string | undefined
  /** Der Worktree, wenn es ihn gibt; er bleibt (Q14). */
  worktree?: string | undefined
  failure?: FailureKind | undefined
  /** `claude --bg` lief schon; die Session kann trotzdem laufen. */
  launched?: true | undefined
}

/** Warum der Wächter angehalten hat: heute nur nach `PAUSE_AFTER_FAILURES` gescheiterten Starts (Q14). */
interface AutopilotPause {
  reason: 'start-failures'
  at: number
}

/**
 * Was der Wächter je Ordner gespeichert behält, auch über einen Neustart:
 * die gescheiterten Starts der Automatik hintereinander (`streak`), ob er
 * angehalten hat, und die gescheiterten Starts je Ticket.
 */
export interface AutopilotMemory {
  streak: number
  paused?: AutopilotPause | undefined
  failures: FailedStart[]
}

export const EMPTY_MEMORY: AutopilotMemory = { streak: 0, failures: [] }

/** Ein gelungener Start, bis die Warteschlange das Ticket als beansprucht sieht oder `until` vorbei ist. */
export interface SettlingStart {
  ticket: string
  sessionId: SessionId
  until: number
}

const failedStart = v.object({
  ticket: v.string(),
  reason: v.picklist(UNATTENDED_START_REASONS),
  at: v.number(),
  output: orUndefined(v.string()),
  worktree: orUndefined(v.string()),
  failure: orUndefined(failureSchema.entries.kind),
  launched: orUndefined(v.literal(true))
})

const storedMemory = v.object({
  streak: orUndefined(v.pipe(v.number(), v.integer(), v.minValue(0))),
  paused: orUndefined(v.object({ reason: v.literal('start-failures'), at: v.number() })),
  failures: orUndefined(v.array(v.unknown()))
})

/** Nur die gesetzten Felder eines gelesenen Starts. */
function failedStartOf(stored: unknown): FailedStart | undefined {
  const parsed = v.safeParse(failedStart, stored)
  if (!parsed.success) return undefined
  const { ticket, reason, at, output, worktree, failure, launched } = parsed.output
  return {
    ticket,
    reason,
    at,
    ...(output !== undefined && { output }),
    ...(worktree !== undefined && { worktree }),
    ...(failure !== undefined && { failure }),
    ...(launched && { launched })
  }
}

/** Liest, was der Wächter gespeichert hat; ungültige Teile fallen weg, ein ungültiger Start allein. */
export function readAutopilotMemory(stored: unknown): AutopilotMemory {
  const parsed = v.safeParse(storedMemory, asObject(stored))
  if (!parsed.success) return EMPTY_MEMORY
  const { streak, paused, failures } = parsed.output
  return {
    streak: streak ?? 0,
    ...(paused && { paused }),
    failures: (failures ?? []).map(failedStartOf).filter((one) => one !== undefined)
  }
}

/**
 * Die Sessions mit Status *läuft*, die der Autopilot gestartet hat
 * (`automatic`, always-on-agents/06): Nur sie belegen einen Platz (Q8).
 * Sessions, die der Nutzer selbst startet, bremsen den Autopiloten nicht.
 */
export function runningAutomatic(sessions: readonly Pick<Session, 'id' | 'status' | 'automatic'>[]): Set<SessionId> {
  return new Set(sessions.filter(({ status, automatic }) => status === 'running' && automatic).map(({ id }) => id))
}

/** Ein Lauf, wie `occupyingSessions` ihn braucht (`AutopilotRun` aus `runs.ts`). */
interface LaunchedRun {
  ticket: string
  worktree?: string | undefined
  launched?: true | undefined
}

/**
 * Die Sessions mit Status *läuft*, die einen Platz belegen (Q8): die des
 * Autopiloten (`runningAutomatic`) und die in einem Worktree, in dem
 * `claude --bg` schon lief, die App die Session aber nicht fand (`launched`):
 * Sie trägt kein Kennzeichen „automatisch“, arbeitet aber für ihn. Solche
 * Worktrees nennen die gemerkten Fehlstarts und der jeweils letzte Lauf eines
 * Tickets. `runs`: die ältesten zuerst.
 */
export function occupyingSessions(
  sessions: readonly Pick<Session, 'id' | 'status' | 'automatic' | 'worktree'>[],
  { failures, runs }: { failures: readonly FailedStart[]; runs: readonly LaunchedRun[] }
): Set<SessionId> {
  const latest = new Map(runs.map((run) => [run.ticket, run]))
  const launched = new Set(
    [...failures, ...latest.values()].flatMap(({ worktree, launched: was }) =>
      was && worktree !== undefined ? [worktree] : []
    )
  )
  const unmarked = sessions.filter(
    ({ status, worktree }) => status === 'running' && worktree !== undefined && launched.has(worktree)
  )
  return new Set([...runningAutomatic(sessions), ...unmarked.map(({ id }) => id)])
}

/** Was der Wächter für eine Entscheidung weiß. */
export interface WatchFacts {
  queue: AutopilotQueue
  config: AutopilotConfig
  memory: AutopilotMemory
  starting: ReadonlySet<string>
  settling: readonly SettlingStart[]
  /** Fehlstarts, deren Worktree noch nicht gemeldet ist, und Starts ohne Fenster (`WaitingWorktree`). */
  waiting?: readonly WaitingWorktree[] | undefined
  /** Die Sessions, die einen Platz belegen (`occupyingSessions`). */
  running: ReadonlySet<SessionId>
}

/** Die belegten Plätze: laufende Sessions, laufende Starts und gelungene, deren Session noch nicht läuft. */
export function occupiedSlots({ starting, settling, running }: Pick<WatchFacts, 'starting' | 'settling' | 'running'>) {
  return running.size + starting.size + settling.filter(({ sessionId }) => !running.has(sessionId)).length
}

const clamp = (concurrency: number): number =>
  Math.min(MAX_CONCURRENCY, Math.max(1, Number.isInteger(concurrency) ? concurrency : 1))

/** Die Tickets, die der Wächter selbst nicht startet: laufende, gerade gelungene und gescheiterte Starts. */
function excluded({ starting, settling, memory, waiting = [] }: WatchFacts) {
  return new Set(
    [
      [...starting],
      settling.map(({ ticket }) => ticket),
      memory.failures.map(({ ticket }) => ticket),
      waiting.map(({ ticket }) => ticket)
    ].flat()
  )
}

/**
 * Die Tickets, die der Wächter jetzt startet, vorn zuerst: abholbare, die er
 * nicht ausnimmt, bis die Gleichzeitigkeit erreicht ist (Q8). Keine, wenn er
 * aus ist (Q20), angehalten hat (Q14) oder keine Auslöserspalte gilt. Was
 * nichts zu holen hat, startet nichts: kein Modellaufruf (Q28).
 */
export function ticketsToStart(facts: WatchFacts): string[] {
  const { queue, config, memory } = facts
  if (!config.on || memory.paused || queue.trigger.kind === 'none') return []
  const free = clamp(config.concurrency) - occupiedSlots(facts)
  if (free <= 0) return []
  const skip = excluded(facts)
  return queue.pickable
    .map(({ ticket }) => ticket.path)
    .filter((path) => !skip.has(path))
    .slice(0, free)
}

/**
 * Ob die Warteschlange das Ticket mit lebender Session sieht: beansprucht oder
 * zurückgehalten wegen `live`, auch außerhalb der Auswahl (Q57).
 */
function isLive(queue: AutopilotQueue, ticket: string): boolean {
  return (
    queue.claimed.some((entry) => entry.ticket.path === ticket) ||
    [queue.held, queue.unpicked].some((list) =>
      list.some((entry) => entry.ticket.path === ticket && entry.reason === 'live')
    )
  )
}

/** Die abholbaren Tickets, ausgewählt oder nicht (Q57): `pickable` und `unpicked` ohne Grund. */
const pickableAnyScope = (queue: AutopilotQueue) => [
  ...queue.pickable,
  ...queue.unpicked.filter(({ reason }) => reason === undefined)
]

/**
 * Die gelungenen Starts, die noch nicht als beansprucht erscheinen und nicht
 * abgelaufen sind. Hängengeblieben erscheint ein Ticket auch, solange seine
 * Session noch nicht gelistet ist; ist sie gelistet (`sessions`) und wartet
 * frei, endet „gerade gestartet“ ebenso.
 */
export function stillSettling(
  settling: readonly SettlingStart[],
  queue: AutopilotQueue,
  now: number,
  sessions: readonly Pick<Session, 'id'>[] = []
) {
  const stuck = (ticket: string, sessionId: SessionId): boolean =>
    queue.stuck.some((entry) => entry.ticket.path === ticket) && sessions.some(({ id }) => id === sessionId)
  return settling.filter(
    ({ ticket, sessionId, until }) => now < until && !isLive(queue, ticket) && !stuck(ticket, sessionId)
  )
}

/**
 * Die gescheiterten Starts, die noch gelten. Einer fällt weg, wenn an seinem
 * Ticket eine Session lebt (auch nach `launched`), wenn sein Worktree
 * aufgeräumt ist und das Ticket ohne Worktree abholbar wäre (Q37), oder wenn
 * das Ticket in keiner Liste mehr steht (geschlossen, gelöscht, eingestellt).
 * Ein Feature außerhalb der Auswahl ändert daran nichts (`unpicked`, Q57):
 * Nach erneuter Auswahl startet der Wächter es nicht still neu. `seenSince`: Starts, die nach dem Lesen der Warteschlange
 * scheiterten, sieht sie noch nicht; sie bleiben. `unreadable`: Tickets, die
 * sich gerade nicht lesen ließen; ihre bleiben auch.
 */
export function keptFailures(
  failures: readonly FailedStart[],
  queue: AutopilotQueue,
  {
    seenSince,
    unreadable = [],
    waiting = []
  }: { seenSince: number; unreadable?: readonly string[]; waiting?: readonly WaitingWorktree[] }
): FailedStart[] {
  const listed = (ticket: string): boolean =>
    [queue.pickable, queue.held, queue.unpicked, queue.claimed, queue.stuck].some((list) =>
      list.some((entry) => entry.ticket.path === ticket)
    )
  const pickables = pickableAnyScope(queue)
  return failures.filter((failed) => {
    if (failed.at >= seenSince || unreadable.includes(failed.ticket)) return true
    if (waiting.some(({ ticket }) => ticket === failed.ticket)) return true
    if (isLive(queue, failed.ticket) || !listed(failed.ticket)) return false
    const pickable = pickables.find((entry) => entry.ticket.path === failed.ticket)
    return !(failed.worktree !== undefined && pickable && pickable.worktree === undefined)
  })
}

/**
 * Ein Fehlstart mit Worktree, bis die Warteschlange das Ticket mit diesem
 * Worktree sieht: Git meldet einen neuen Worktree erst mit dem nächsten Blick.
 * Bis dahin sähe das Ticket aus wie eines, dessen Worktree aufgeräumt ist (Q37),
 * und der Fehlstart fiele weg. Höchstens bis `until`.
 */
export interface WaitingWorktree {
  ticket: string
  until: number
}

/** Ob die Warteschlange das Ticket mit Worktree sieht. */
function withWorktree(queue: AutopilotQueue, ticket: string): boolean {
  return (
    pickableAnyScope(queue).some((entry) => entry.ticket.path === ticket && entry.worktree !== undefined) ||
    [queue.claimed, queue.stuck].some((list) => list.some((entry) => entry.ticket.path === ticket))
  )
}

/** Die Fehlstarts, deren Worktree die Warteschlange noch nicht sieht und deren Frist nicht vorbei ist. */
export function stillWaiting(waiting: readonly WaitingWorktree[], queue: AutopilotQueue, now: number) {
  return waiting.filter(({ ticket, until }) => now < until && !withWorktree(queue, ticket))
}

/**
 * Was der Wächter sich nach einem Start merkt. Gelungen: Der gescheiterte
 * Start des Tickets fällt weg; ein Start der Automatik setzt die Reihe zurück.
 * Gescheitert: Ursache, Zeit und Ausgabe am Ticket; ein Start der Automatik
 * zählt zur Reihe, nach `PAUSE_AFTER_FAILURES` hält der Wächter an (Q14).
 * `manual` („Erneut starten“): zählt nicht und hebt „angehalten“ nicht auf
 * (Q36). `no-window`: Kein Fenster der Umgebung ist offen; das ist kein
 * Fehlstart, der Wächter endet ohnehin.
 */
export function afterStart(
  memory: AutopilotMemory,
  ticket: string,
  result: UnattendedStartOutcome,
  { now, manual }: { now: number; manual: boolean }
): AutopilotMemory {
  const others = memory.failures.filter((failed) => failed.ticket !== ticket)
  if ('sessionId' in result) return { ...memory, streak: manual ? memory.streak : 0, failures: others }
  if (result.reason === 'no-window') return memory
  const { reason, output, worktree, failure, launched } = result
  const failed: FailedStart = {
    ticket,
    reason,
    at: now,
    ...(output !== undefined && { output }),
    ...(worktree !== undefined && { worktree }),
    ...(failure !== undefined && { failure }),
    ...(launched && { launched })
  }
  const streak = manual ? memory.streak : memory.streak + 1
  const pauses = !memory.paused && streak >= PAUSE_AFTER_FAILURES
  return {
    ...memory,
    streak,
    failures: [...others, failed],
    ...(pauses && { paused: { reason: 'start-failures', at: now } })
  }
}

/** „Fortsetzen“: Der Wächter holt wieder, die Reihe beginnt von vorn. Die gescheiterten Tickets bleiben. */
export function resumed(memory: AutopilotMemory): AutopilotMemory {
  return { streak: 0, failures: memory.failures }
}

/**
 * Warum „Erneut starten“ nichts startet, bevor es den Start versucht:
 * `starting`, wenn ein Start des Tickets läuft oder gerade gelang (die Session
 * ist noch nicht gelistet); `working`, wenn im Worktree des Tickets eine
 * Session arbeitet (`isWorkingSession`). Neben einer freien startet es: Das
 * Ticket ist dann hängengeblieben (Q13).
 */
const RETRY_REFUSALS = ['starting', 'working'] as const

type RetryRefusal = (typeof RETRY_REFUSALS)[number]

/**
 * Wie „Erneut starten“ endet (Q36): die neue Session oder der Grund, warum
 * keine startete (`RETRY_REFUSALS` oder der Grund des Starts). Ursache, Zeit
 * und Ausgabe eines Fehlstarts stehen danach im Stand (`stuck`).
 */
export type RetryOutcome = { sessionId: SessionId } | { reason: UnattendedStartReason | RetryRefusal }

/** Die Gründe von `RetryOutcome`, für das Schema im Vertrag. */
export const RETRY_REASONS = [...UNATTENDED_START_REASONS, ...RETRY_REFUSALS] as const

/** Ob „Erneut starten“ das Ticket jetzt nicht starten darf, und warum; `undefined`: Es darf. */
export function retryRefusal(
  ticket: string,
  {
    starting,
    settling,
    worktree,
    sessions
  }: Pick<WatchFacts, 'starting' | 'settling'> & {
    worktree: string | undefined
    sessions: readonly Parameters<typeof isWorkingSession>[0][]
  }
): RetryRefusal | undefined {
  if (starting.has(ticket) || settling.some((one) => one.ticket === ticket)) return 'starting'
  if (worktree === undefined) return undefined
  return sessions.some((session) => session.worktree === worktree && isWorkingSession(session)) ? 'working' : undefined
}

/** Ein hängengebliebenes Ticket (Q13), mit dem gescheiterten Start, wenn es einen gibt (Q33). */
interface StuckEntry {
  ticket: string
  worktree?: string | undefined
  failed?: FailedStart | undefined
}

/**
 * Der Stand des Wächters für den Dialog „Autopilot“ (always-on-agents/08).
 * Tickets stehen als Pfad; Titel und Spalte hat die Oberfläche aus dem Board.
 * `known`: Der Wächter kennt Board, Worktrees und Status der Sessions; vorher
 * sind die Listen leer, und er startet nichts. `running`: die belegten Plätze
 * (Q8, Q32). `stuck`: hängengebliebene Tickets und solche, deren letzter Start
 * scheiterte (Q13, Q33). `pickable`: was er als Nächstes holt.
 */
export interface AutopilotState {
  known: boolean
  on: boolean
  paused?: AutopilotPause | undefined
  concurrency: number
  running: number
  trigger: TriggerColumn | undefined
  starting: string[]
  pickable: { ticket: string; worktree?: string | undefined }[]
  held: { ticket: string; reason: HoldReason }[]
  claimed: { ticket: string; worktree: string }[]
  stuck: StuckEntry[]
}

/** Der Stand, solange der Wächter Board, Worktrees oder Status noch nicht kennt. */
export function unknownState(
  config: AutopilotConfig,
  memory: AutopilotMemory,
  starting: ReadonlySet<string>
): AutopilotState {
  return {
    known: false,
    on: config.on,
    ...(memory.paused && { paused: memory.paused }),
    concurrency: config.concurrency,
    running: starting.size,
    trigger: undefined,
    starting: [...starting],
    pickable: [],
    held: [],
    claimed: [],
    stuck: memory.failures.map((failed) => ({
      ticket: failed.ticket,
      ...(failed.worktree !== undefined && { worktree: failed.worktree }),
      failed
    }))
  }
}

/** Der Stand des Wächters aus dem, was er weiß; siehe `AutopilotState`. */
export function watchState(facts: WatchFacts): AutopilotState {
  const { queue, config, memory, starting, settling } = facts
  const failedOf = (ticket: string) => memory.failures.find((failed) => failed.ticket === ticket)
  const skip = excluded(facts)
  // Was gerade startet oder gelang, ist nicht hängengeblieben: Seine Session ist nur noch nicht gelistet.
  const busy = new Set([...starting, ...settling.map(({ ticket }) => ticket)])
  const stuck: StuckEntry[] = [
    ...queue.stuck
      .filter(({ ticket }) => !busy.has(ticket.path))
      .map(({ ticket, worktree }) => {
        const failed = failedOf(ticket.path)
        return { ticket: ticket.path, worktree, ...(failed && { failed }) }
      }),
    // Ein Fehlstart steht hier auch, wenn sein Feature nicht ausgewählt ist (Q57).
    ...pickableAnyScope(queue).flatMap(({ ticket, worktree }) => {
      const failed = failedOf(ticket.path)
      if (!failed || busy.has(ticket.path)) return []
      return [{ ticket: ticket.path, ...(worktree !== undefined && { worktree }), failed }]
    })
  ]
  return {
    known: true,
    on: config.on,
    ...(memory.paused && { paused: memory.paused }),
    concurrency: config.concurrency,
    running: occupiedSlots(facts),
    trigger: queue.trigger,
    starting: [...starting],
    pickable: queue.pickable
      .filter(({ ticket }) => !skip.has(ticket.path))
      .map(({ ticket, worktree }) => ({ ticket: ticket.path, ...(worktree !== undefined && { worktree }) })),
    held: queue.held.map(({ ticket, reason }) => ({ ticket: ticket.path, reason })),
    claimed: queue.claimed.map(({ ticket, worktree }) => ({ ticket: ticket.path, worktree })),
    stuck
  }
}
