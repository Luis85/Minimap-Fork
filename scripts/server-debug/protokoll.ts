/** Was `main.log` über den Server sagt: Starts, Stillstände des Hauptthreads, Warnungen und Fehler. Rein. */

export interface LogEntry {
  /** Millisekunden seit 1970. */
  at: number
  level: string
  operation: string
  fields: Record<string, unknown>
}
export interface Stall {
  at: number
  ms: number
  cpuMs: number
  /** Die benannten Vorgänge, zuerst der mit der längsten Arbeit am Stück. */
  during: string[]
}
export interface LogReport {
  starts: number[]
  /** Starts, vor denen kein geordnetes Ende steht: Der vorige Lauf brach ab. */
  afterCrash: number[]
  stalls: {
    count: number
    totalMs: number
    longest: Stall[]
    operations: { name: string; count: number; ms: number }[]
  }
  problems: { level: string; operation: string; count: number; last: number; message?: string }[]
}

const STALL = 'main-thread.blocked'
const MOST = 10
/** Darunter wartete der Prozess mehr, als er rechnete, etwa auf die Platte oder auf Speicher. */
const BUSY_SHARE = 0.5

/** Eine Zeile des Protokolls; `undefined` bei allem anderen, etwa einer halben Zeile. */
export function entryIn(line: string): LogEntry | undefined {
  let value: unknown
  try {
    value = JSON.parse(line)
  } catch {
    return undefined
  }
  if (typeof value !== 'object' || value === null) return undefined
  const { at, level, operation, ...fields } = value as Record<string, unknown>
  const time = typeof at === 'string' ? Date.parse(at) : Number.NaN
  if (Number.isNaN(time) || typeof operation !== 'string') return undefined
  // Ältere Fassungen schrieben Fehler ohne Stufe.
  return { at: time, level: typeof level === 'string' ? level : 'error', operation, fields }
}

export const entriesIn = (text: string): LogEntry[] => text.split('\n').flatMap((line) => entryIn(line) ?? [])

export function stallIn({ at, operation, fields }: LogEntry): Stall | undefined {
  const { ms, cpuMs, during } = fields
  if (operation !== STALL || typeof ms !== 'number') return undefined
  const names = Array.isArray(during) ? during.filter((name) => typeof name === 'string') : []
  return { at, ms, cpuMs: typeof cpuMs === 'number' ? cpuMs : 0, during: names }
}

/**
 * Rechnete der Prozess, oder wartete er? `cpuMs` zählt alle Threads zusammen, auch Worker und Speicherbereinigung: Welcher
 * rechnete, zeigt erst die Aufzeichnung.
 */
export const wasBusy = ({ ms, cpuMs }: Stall): boolean => cpuMs >= ms * BUSY_SHARE

export const isProblem = ({ level, operation }: LogEntry): boolean =>
  (level === 'warn' || level === 'error') && operation !== STALL

/** Wann der letzte Start war; ohne einen die erste Zeile. */
export const lastStart = (entries: readonly LogEntry[]): number =>
  (entries.findLast(({ operation }) => operation === 'app.start') ?? entries[0])?.at ?? 0

function startsIn(entries: readonly LogEntry[]): Pick<LogReport, 'starts' | 'afterCrash'> {
  const starts: number[] = []
  const afterCrash: number[] = []
  let isRunning = false
  for (const { at, operation } of entries) {
    if (operation === 'app.quit') isRunning = false
    if (operation !== 'app.start') continue
    if (isRunning) afterCrash.push(at)
    starts.push(at)
    isRunning = true
  }
  return { starts, afterCrash }
}

function stallsIn(entries: readonly LogEntry[]): LogReport['stalls'] {
  const stalls = entries.flatMap((entry) => stallIn(entry) ?? [])
  const operations = new Map<string, { name: string; count: number; ms: number }>()
  for (const { ms, during } of stalls)
    for (const name of during) {
      const sum = operations.get(name) ?? { name, count: 0, ms: 0 }
      operations.set(name, { name, count: sum.count + 1, ms: sum.ms + ms })
    }
  return {
    count: stalls.length,
    totalMs: stalls.reduce((sum, { ms }) => sum + ms, 0),
    longest: stalls.toSorted((a, b) => b.ms - a.ms).slice(0, MOST),
    operations: [...operations.values()].toSorted((a, b) => b.ms - a.ms).slice(0, MOST)
  }
}

function problemsIn(entries: readonly LogEntry[]): LogReport['problems'] {
  const problems = new Map<string, LogReport['problems'][number]>()
  for (const { at, level, operation, fields } of entries.filter(isProblem)) {
    const message = textOf(fields)
    const key = JSON.stringify([level, operation, message])
    const count = (problems.get(key)?.count ?? 0) + 1
    problems.set(key, { level, operation, count, last: at, ...(message !== undefined && { message }) })
  }
  return [...problems.values()].toSorted((a, b) => b.count - a.count)
}

/** Woran eine Meldung zu erkennen ist, gekürzt: der Fehlertext, sonst der Grund. */
export function textOf({ message, reason }: Record<string, unknown>): string | undefined {
  const text = message ?? reason
  return typeof text === 'string' ? text.split('\n', 1)[0]?.slice(0, 160) : undefined
}

/** Wertet das Protokoll in diesem Zeitraum aus. Ob ein Start auf einen Abbruch folgt, sagen auch die Zeilen davor. */
export function reportOf(entries: readonly LogEntry[], from: number, to = Number.POSITIVE_INFINITY): LogReport {
  const isWithin = (at: number): boolean => at >= from && at <= to
  const { starts, afterCrash } = startsIn(entries)
  const within = entries.filter(({ at }) => isWithin(at))
  return {
    starts: starts.filter(isWithin),
    afterCrash: afterCrash.filter(isWithin),
    stalls: stallsIn(within),
    problems: problemsIn(within)
  }
}
