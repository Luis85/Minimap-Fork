/**
 * Die Laufzeiten der Checks (checks/07, 08): was von einem Lauf bleibt, wenn das Journal ihn entfernt, und was daraus
 * folgt. Ansicht und Agenten rechnen beide hier. Keine Ausgaben, keine Namen von Personen. Rein.
 */
import * as v from 'valibot'
import type { CheckReport } from './results'

export const MEASURED_STATES = ['passed', 'failed', 'cancelled', 'broken'] as const
const count = v.pipe(v.number(), v.minValue(0))
const text = v.pipe(v.string(), v.nonEmpty())

/** Ein beendeter Lauf. `durationMs` ohne jedes Warten; `uncommitted`: Er lief auch mit nicht committeten Änderungen. */
const measurement = v.object({
  run: text,
  check: text,
  startedAt: count,
  durationMs: count,
  waitedMs: count,
  state: v.picklist(MEASURED_STATES),
  commit: v.optional(text),
  uncommitted: v.optional(v.literal(true)),
  /** Ein Mensch entschied, kein Skript (checks/16). */
  manual: v.optional(v.literal(true)),
  /** Der Anfang der Fassung (`shortVersion`) und der Pull Request, dessen Ereignis ihn startete. */
  version: v.optional(text),
  pull: v.optional(text),
  /** Der Worktree, in dem er lief; fehlt beim Ordner des Projekts. */
  worktree: v.optional(text),
  /** Der Lauf der Gruppe, die ihn aufrief. */
  calledBy: v.optional(text)
})
export type Measurement = v.InferOutput<typeof measurement>

/** Ob ein Lauf ein Ergebnis hat; keines ändert sich danach noch einmal (checks/15). */
export const hasResult = ({ state }: { state: string }): boolean => state === 'passed' || state === 'failed'

/** Der Stand des Ordners, als ein Lauf von Hand begann. */
const origin = v.object({ run: text, commit: text, uncommitted: v.optional(v.literal(true)) })
export type RunOrigin = v.InferOutput<typeof origin>

/** Was sich nicht lesen lässt, fehlt, statt das Übrige zu sperren. */
const readable = <T>(schema: v.GenericSchema<unknown, T>, value: unknown): T[] =>
  (Array.isArray(value) ? value : []).flatMap((one) => {
    const parsed = v.safeParse(schema, one)
    return parsed.success ? [parsed.output] : []
  })
export const readMeasurements = (value: unknown) => readable(measurement, value)
export const readOrigins = (value: unknown) => readable(origin, value)

/** Genug, um zwei Fassungen zu trennen; die ganze machte jede Zeile um ein Drittel länger. */
export const shortVersion = (version: string) => version.slice(0, 16)

/** `undefined`, solange er läuft oder wartet. */
export function measured(result: CheckReport): Measurement | undefined {
  const state = MEASURED_STATES.find((one) => one === result.state)
  if (!state) return undefined
  const {
    run,
    name: check,
    startedAt,
    durationMs,
    waitedMs,
    commit,
    calledBy,
    version,
    pull,
    manual,
    worktree
  } = result
  return {
    ...{ run, check, startedAt, durationMs, waitedMs, state },
    ...(commit && { commit }),
    ...(manual && { manual }),
    ...(version && { version: shortVersion(version) }),
    ...(pull && { pull }),
    ...(worktree && { worktree }),
    ...(calledBy && { calledBy })
  }
}

/** Wartet ein Check der Gruppe, zählt das auch bei ihr nicht als Laufzeit; der Commit kommt vom ersten Aufrufer. */
export function settled(all: readonly Measurement[], origins: readonly RunOrigin[]): Measurement[] {
  const byRun = new Map(all.map((one) => [one.run, one]))
  const known = new Map(origins.map((one) => [one.run, one]))
  const below = new Map<string, Measurement[]>()
  for (const one of all) if (one.calledBy) below.set(one.calledBy, [...(below.get(one.calledBy) ?? []), one])
  const waited = (one: Measurement, seen = new Set<string>()): number => {
    if (seen.has(one.run)) return 0
    seen.add(one.run)
    return (below.get(one.run) ?? []).reduce((sum, child) => sum + child.waitedMs + waited(child, seen), 0)
  }
  const first = (one: Measurement, depth = 0): string => {
    const caller = one.calledBy
    if (!caller || depth > 100) return one.run
    const parent = byRun.get(caller)
    return parent ? first(parent, depth + 1) : caller
  }
  return all.map((one) => {
    const extra = waited(one)
    const from = known.get(first(one))
    return {
      ...one,
      ...{ durationMs: Math.max(0, one.durationMs - extra), waitedMs: one.waitedMs + extra },
      ...(!one.commit && from && { commit: from.commit, ...(from.uncommitted && { uncommitted: from.uncommitted }) })
    }
  })
}

function median(values: readonly number[]): number | undefined {
  if (!values.length) return undefined
  const sorted = values.toSorted((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1]! + sorted[middle]!) / 2)
}

/** So viele Läufe braucht jede Seite, bevor ein Unterschied kein Zufall mehr heißt. */
const SIDE = 3
const SLOWER = 1.25
const AT_LEAST = 1000

/** Der Commit, ab dem die Läufe deutlich länger dauern: dort, wo zwei Mittelwerte die Reihe am besten beschreiben. */
function slowerSince(passed: readonly Measurement[]): string | undefined {
  const times = passed.map(({ durationMs }) => durationMs)
  const spread = (part: readonly number[]) => {
    const middle = median(part) ?? 0
    return part.reduce((sum, value) => sum + Math.abs(value - middle), 0)
  }
  let best: { at: number; cost: number } | undefined
  for (let at = SIDE; at <= times.length - SIDE; at++) {
    const cost = spread(times.slice(0, at)) + spread(times.slice(at))
    if (!best || cost < best.cost) best = { at, cost }
  }
  if (!best) return undefined
  const before = median(times.slice(0, best.at)) ?? 0
  const after = median(times.slice(best.at)) ?? 0
  return after >= before * SLOWER && after - before >= AT_LEAST ? passed[best.at]?.commit : undefined
}

/** Je Check der Gruppe die typische Dauer in ihren bestandenen Läufen. */
function partsOf(passed: readonly Measurement[], all: readonly Measurement[]) {
  const groups = new Set(passed.map(({ run }) => run))
  const times = new Map<string, number[]>()
  for (const { check, calledBy, durationMs } of all)
    if (calledBy && groups.has(calledBy)) times.set(check, [...(times.get(check) ?? []), durationMs])
  return [...times].map(([name, values]) => ({ name, typicalMs: median(values) ?? 0 }))
}

/** Die Werte eines Checks seit `since`, ältester Lauf zuerst. Typische und längste Dauer zählen nur bestandene Läufe. */
export function metricsOf(name: string, all: readonly Measurement[], since: number) {
  const history = all
    .filter(({ check, startedAt }) => check === name && startedAt >= since)
    .toSorted((a, b) => a.startedAt - b.startedAt)
  const number = (state: Measurement['state']) => history.filter((one) => one.state === state).length
  const passed = history.filter(({ state }) => state === 'passed')
  const last = history.findLast(hasResult)
  const typicalMs = median(passed.filter(({ manual }) => !manual).map(({ durationMs }) => durationMs))
  const parts = partsOf(passed, all)
  const failed = number('failed')
  const slower = slowerSince(passed)
  return {
    ...{ name, runs: history.length },
    ...{ passed: passed.length, failed, cancelled: number('cancelled'), broken: number('broken') },
    ...(last && { lastMs: last.durationMs, failedShare: failed / (passed.length + failed) }),
    ...(typicalMs !== undefined && { typicalMs, longestMs: Math.max(...passed.map(({ durationMs }) => durationMs)) }),
    ...(slower && { slowerSince: slower }),
    ...(parts.length && { parts }),
    history
  }
}
