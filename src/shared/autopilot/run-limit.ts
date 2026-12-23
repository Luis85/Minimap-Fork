/**
 * Die Zeitgrenze eines Laufs (laufgrenzen/05): wann ein Lauf sie erreicht, was
 * der Wächter sich von einem gescheiterten Stopp merkt, wann er nach
 * Grenzstopps in Folge anhält und welche Tickets er danach nicht selbst holt.
 * Reine Funktionen; Zeit kommt als Parameter. Ausgeführt von
 * `src/main/autopilot/time-limit.ts`.
 */
import * as v from 'valibot'
import { failureSchema, type FailureKind } from '../failure'
import { DEFAULT_TIME_LIMIT, type AutopilotConfig } from './config'
import type { AutopilotQueue, HoldReason } from './queue'

/** Die Arten der Grenze am Lauf (`AutopilotRun.limit`), die Wörter in `status.autopilotLimit`. */
export const RUN_LIMITS = ['time'] as const

export type RunLimit = (typeof RUN_LIMITS)[number]

/** Ein Lauf, wie die Grenze ihn braucht (`AutopilotRun` aus `runs.ts`). */
interface LimitRun {
  ticket: string
  start: number
  end?: number | undefined
  result: string
}

/** Ein Lauf über der Grenze, dessen Stopp scheiterte: Er bleibt offen, einen zweiten Versuch gibt es nicht von selbst. */
export interface StopFailure {
  ticket: string
  /** Der Start des Laufs; mit dem Ticket sein Schlüssel. */
  start: number
  reason: FailureKind
}

/** `StopFailure` als Schema, für das Gedächtnis und den Vertrag. */
export const stopFailureSchema = v.object({
  ticket: v.string(),
  start: v.number(),
  reason: failureSchema.entries.kind
})

/** Ist es derselbe Lauf? Je Ticket beginnt höchstens einer zur selben Zeit. */
export const sameRun = (one: Pick<LimitRun, 'ticket' | 'start'>, other: Pick<LimitRun, 'ticket' | 'start'>): boolean =>
  one.ticket === other.ticket && one.start === other.start

/** Die Grenze in Minuten, ab Werk `DEFAULT_TIME_LIMIT`; abschalten lässt sie sich nicht. */
export const limitMinutes = (config: Pick<AutopilotConfig, 'timeLimit'>): number =>
  config.timeLimit ?? DEFAULT_TIME_LIMIT

/** Wann ein Lauf die Grenze erreicht: Wanduhr ab seinem Start. */
export const limitAt = (run: Pick<LimitRun, 'start'>, config: Pick<AutopilotConfig, 'timeLimit'>): number =>
  run.start + limitMinutes(config) * 60_000

/** Die Fristen der offenen Läufe für den Wecker des Wächters. Was vor `since` ablief, hat die Lesung schon behandelt. */
export function limitDeadlines(
  runs: readonly LimitRun[],
  config: Pick<AutopilotConfig, 'timeLimit'>,
  since: number
): { until: number }[] {
  return runs
    .filter(({ end }) => end === undefined)
    .map((run) => ({ until: limitAt(run, config) }))
    .filter(({ until }) => until > since)
}

/**
 * Wie viele Läufe zuletzt in Folge an der Grenze endeten, nach ihrem Ende
 * geordnet; jedes andere Ergebnis beginnt die Reihe neu. `since`: das letzte
 * „Fortsetzen“, ältere Läufe zählen nicht.
 */
export function limitStreak(runs: readonly LimitRun[], since = -Infinity): number {
  const ended = runs
    .flatMap(({ end, result }) => (end !== undefined && end > since ? [{ end, result }] : []))
    .sort((one, other) => one.end - other.end)
  return ended.length - 1 - ended.findLastIndex(({ result }) => result !== 'limit-stopped')
}

/** Was zurückgehalten wird: Abholbares und Tickets, deren beendete Session die Liste nicht mehr nennt (`unknown`). */
const restartable = ({ reason }: { reason?: HoldReason }): boolean => reason === undefined || reason === 'unknown'

/**
 * Die Warteschlange ohne die Tickets, deren letzter Lauf an der Grenze endete:
 * Sie stehen unter `atLimit`, auch wenn sie noch in der Auslöserspalte sind.
 * Der Wächter startet sie nie selbst, nur „Erneut starten“ (ein neuer Lauf).
 */
export function holdAtLimit(
  queue: AutopilotQueue,
  runs: readonly (LimitRun & { worktree?: string | undefined })[]
): AutopilotQueue {
  const latest = new Map(runs.map((run) => [run.ticket, run]))
  const stopped = new Map([...latest].filter(([, { result }]) => result === 'limit-stopped'))
  const { pickable, held, unpicked } = queue
  const rows: AutopilotQueue['unpicked'] = [...pickable, ...held, ...unpicked]
  const atLimit = rows.filter(restartable).flatMap(({ ticket, worktree: known, reason }) => {
    const run = stopped.get(ticket.path)
    const worktree = known ?? (reason && run?.worktree)
    return run ? [{ ticket, ...(worktree !== undefined && { worktree }) }] : []
  })
  if (!atLimit.length) return queue
  const moved = new Set<string>(atLimit.map(({ ticket }) => ticket.path))
  const others = ({ ticket }: { ticket: { path: string } }) => !moved.has(ticket.path)
  return {
    ...queue,
    pickable: pickable.filter(others),
    held: held.filter(others),
    unpicked: unpicked.filter(others),
    atLimit
  }
}
