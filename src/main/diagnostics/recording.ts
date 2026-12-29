/**
 * Die Aufzeichnung der Leistung (remote-control/361): Solange sie läuft, fasst sie jeden benannten Vorgang des
 * Hauptprozesses zusammen, statt einzelne Proben zu behalten. Heraus kommt eine Rangliste nach Gesamtzeit, dazu die
 * Stillstände des Hauptthreads und die Rechenzeit, die kein Name abdeckt.
 *
 * - **Quelle:** `during` im Wächter des Hauptthreads (`./main-thread.ts`); er meldet hierher nur, wenn eine läuft.
 * - **Inhalt:** nur Namen aus dem Code und Zahlen, nie Eingaben, Antworten, Pfade oder Fehlertexte.
 * - **Speicher:** höchstens `MOST_OPERATIONS` Namen mit je einem festen Histogramm; was darüber kommt, zählt `dropped`.
 *   Median und 90-%-Wert sind darum auf etwa fünf Prozent genau, Summe, Anzahl und längster Lauf genau.
 * - **Ende:** nach der gewählten Zeit von selbst, spätestens nach zehn Minuten. Das Ergebnis bleibt bis zur nächsten.
 */
import type { PerformanceRecording } from '../../shared/agent-api/operations/record-performance'
import type { Sampler } from './hot-spots'

const MOST_OPERATIONS = 200
/** So viele Vorgänge nennt das Ergebnis; `more` zählt die übrigen. */
const MOST_LISTED = 50
const MOST_RUNNING = 20
/** So viele Aufrufer nennt das Ergebnis je Vorgang. */
const MOST_CALLERS = 5
const MOST_STALLS = 10
/** Ab so viel Verspätung zählt ein Takt als Stillstand. */
const STALL_MS = 100
/** Klassen des Histogramms: acht je Verdopplung, ab einem Zehntel einer Millisekunde bis über zehn Minuten. */
const PER_DOUBLING = 8
const SMALLEST_MS = 0.1
const CLASSES = 184

/** Ein beendeter Vorgang, wie ihn der Wächter meldet. */
export interface EndedWork {
  name: string
  began: number
  /** Bis zur Rückgabe am Stück belegte Zeit. */
  atOnce: number
  /** Lief er in einem anderen benannten Vorgang? Dann steckt `atOnce` schon in dessen Zeit. */
  nested: boolean
  /** Der benannte Vorgang, aus dem er kam, auch nach einem Warten; fehlt, wenn keiner mehr lief. */
  caller?: string | undefined
  failed: boolean
}

interface Totals {
  name: string
  count: number
  totalMs: number
  onThreadMs: number
  shortest: number
  longestMs: number
  errors: number
  classes: Uint32Array
  /** Aufrufer kommen aus denselben Namen, also höchstens `MOST_OPERATIONS`. */
  callers: Map<string, { count: number; totalMs: number }>
}

type Stall = PerformanceRecording['stalls']['longest'][number]

interface Run {
  began: number
  until: number
  /** Rechenzeit des Hauptthreads beim Start. */
  cpu: number
  ended?: { at: number; cpu: number; hotSpots: PerformanceRecording['hotSpots'] }
  totals: Map<string, Totals>
  namedMs: number
  dropped: number
  stalls: { count: number; totalMs: number; longest: Stall[] }
}

const classOf = (ms: number) =>
  Math.min(CLASSES - 1, Math.max(0, Math.floor(Math.log2(Math.max(ms, SMALLEST_MS) / SMALLEST_MS) * PER_DOUBLING)))

const round = (ms: number) => Math.round(ms * 10) / 10

/** Der Wert, unter dem der Anteil `share` der Läufe liegt: die Mitte seiner Klasse, nie außerhalb des Gemessenen. */
function quantile({ classes, count, shortest, longestMs }: Totals, share: number): number {
  let left = Math.ceil(count * share)
  const at = classes.findIndex((amount) => (left -= amount) <= 0)
  const middle = SMALLEST_MS * 2 ** ((at + 0.5) / PER_DOUBLING)
  return round(Math.min(longestMs, Math.max(shortest, middle)))
}

export function createRecording(
  clock: { now(): number; threadMs(): number },
  running: () => Iterable<Pick<EndedWork, 'name' | 'began'>>,
  sampler?: Sampler
) {
  let run: Run | undefined

  function finish(current: Run, at: number): void {
    // Zuerst die Rechenzeit: Das Auswerten der Stichproben gehört nicht zum Gemessenen.
    const cpu = clock.threadMs()
    current.ended = { at, cpu, hotSpots: sampler?.stop() }
  }

  /** Die laufende Aufzeichnung; eine, deren Zeit um ist, endet dabei. */
  function active(): Run | undefined {
    if (!run || run.ended) return undefined
    if (clock.now() < run.until) return run
    finish(run, run.until)
    return undefined
  }

  function totalsOf(current: Run, name: string): Totals | undefined {
    const known = current.totals.get(name)
    if (known) return known
    if (current.totals.size >= MOST_OPERATIONS) return undefined
    const fresh: Totals = {
      ...{ name, count: 0, totalMs: 0, onThreadMs: 0, shortest: Infinity, longestMs: 0, errors: 0 },
      classes: new Uint32Array(CLASSES),
      callers: new Map()
    }
    current.totals.set(name, fresh)
    return fresh
  }

  function result(current: Run): PerformanceRecording {
    const at = current.ended ?? { at: clock.now(), cpu: clock.threadMs() }
    const ranked = [...current.totals.values()].toSorted((a, b) => b.totalMs - a.totalMs)
    const cpuMs = at.cpu - current.cpu
    const still = current.ended ? [] : [...running()].filter(({ began }) => began >= current.began)
    const { count, totalMs, longest } = current.stalls
    return {
      state: current.ended ? 'ended' : 'recording',
      elapsedMs: round(at.at - current.began),
      limitMs: current.until - current.began,
      threadCpuMs: round(cpuMs),
      namedMs: round(current.namedMs),
      unnamedMs: round(Math.max(0, cpuMs - current.namedMs)),
      operations: ranked.slice(0, MOST_LISTED).map((totals) => ({
        name: totals.name,
        count: totals.count,
        totalMs: round(totals.totalMs),
        onThreadMs: round(totals.onThreadMs),
        medianMs: quantile(totals, 0.5),
        p90Ms: quantile(totals, 0.9),
        longestMs: round(totals.longestMs),
        errors: totals.errors,
        callers: [...totals.callers]
          .toSorted(([, a], [, b]) => b.totalMs - a.totalMs)
          .slice(0, MOST_CALLERS)
          .map(([name, { count: calls, totalMs: ms }]) => ({ name, count: calls, totalMs: round(ms) }))
      })),
      more: Math.max(0, ranked.length - MOST_LISTED),
      dropped: current.dropped,
      running: still
        .map(({ name, began }) => ({ name, ms: round(at.at - began) }))
        .toSorted((a, b) => b.ms - a.ms)
        .slice(0, MOST_RUNNING),
      ...(current.ended?.hotSpots && { hotSpots: current.ended.hotSpots }),
      stalls: { count, totalMs: round(totalMs), longest }
    }
  }

  return {
    /** Beginnt eine Aufzeichnung und verwirft die vorige. `undefined`, wenn schon eine läuft. */
    start(minutes: number): PerformanceRecording | undefined {
      if (active()) return undefined
      // Das Einschalten hält den Thread selbst kurz an (hier 0,25 s). Danach erst beginnt die Messung.
      sampler?.start()
      const began = clock.now()
      run = {
        ...{ began, until: began + minutes * 60_000, cpu: clock.threadMs() },
        ...{ totals: new Map(), namedMs: 0, dropped: 0, stalls: { count: 0, totalMs: 0, longest: [] } }
      }
      return result(run)
    },
    /** Beendet die laufende. `undefined`, wenn keine läuft. */
    stop(): PerformanceRecording | undefined {
      const current = active()
      if (!current) return undefined
      finish(current, clock.now())
      return result(current)
    },
    /** Der Stand der laufenden oder das Ergebnis der letzten. */
    read(): PerformanceRecording | undefined {
      active()
      return run && result(run)
    },
    /** Zählt einen beendeten Vorgang; einer, der vor der Aufzeichnung begann, zählt nicht. */
    add({ name, began, atOnce, nested, caller, failed }: EndedWork): void {
      const current = active()
      if (!current || began < current.began) return
      if (!nested) current.namedMs += atOnce
      const totals = totalsOf(current, name)
      if (!totals) {
        current.dropped++
        return
      }
      const ms = clock.now() - began
      totals.count++
      totals.totalMs += ms
      totals.onThreadMs += atOnce
      totals.shortest = Math.min(totals.shortest, ms)
      totals.longestMs = Math.max(totals.longestMs, ms)
      if (failed) totals.errors++
      if (caller !== undefined) {
        const from = totals.callers.get(caller) ?? { count: 0, totalMs: 0 }
        totals.callers.set(caller, { count: from.count + 1, totalMs: from.totalMs + ms })
      }
      const at = classOf(ms)
      totals.classes[at] = (totals.classes[at] ?? 0) + 1
    },
    /** Meldet, um wie viel der Takt des Wächters zu spät kam und was dabei lief; beendet eine abgelaufene. */
    beat(lateMs: number, during: () => string[]): void {
      const current = active()
      if (!current || lateMs < STALL_MS) return
      const { stalls } = current
      stalls.count++
      stalls.totalMs += lateMs
      stalls.longest = [...stalls.longest, { ms: round(lateMs), during: during() }]
        .toSorted((a, b) => b.ms - a.ms)
        .slice(0, MOST_STALLS)
    }
  }
}
