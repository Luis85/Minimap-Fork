/**
 * Rechnet aus den Messungen des Kontingents Stand, Tempo, Prognose und Reichweite. Reine Funktionen mit übergebener Zeit;
 * was sich nicht rechnen lässt, trägt einen Grund aus einer festen Liste. Die Sätze dazu baut `kontingent-text.ts`.
 */
import { HOUR, isoOf, type Measurement, MINUTE, periodsOf, stretchesOf, windowsOf } from './kontingent.ts'

export interface Span {
  from: number
  to: number
}

/** Warum es keine Prognose gibt: veraltet, Fenster vorbei, zu wenig Messungen oder kein Zurücksetzen bekannt. */
export type NoForecast = 'stale' | 'expired' | 'one-measurement' | 'too-short' | 'no-reset'

export type Forecast =
  | { reason: NoForecast }
  /** Nichts mehr übrig, bis es sich zurücksetzt. */
  | { outcome: 'empty' }
  | {
      /** `lasts`: reicht auch beim schnelleren Tempo; `runs-out`: reicht auch beim langsameren nicht. */
      outcome: 'lasts' | 'may-run-out' | 'runs-out'
      /** Prozentpunkte je Stunde über alle Messungen seit dem Zurücksetzen. */
      overall: Span
      /** Dasselbe für die zwei Stunden bis zur letzten Messung; `same`: Mehr als diese gibt es nicht. */
      recent: Span | { reason: 'too-short' | 'same' }
      /** Ganze Prozent, nach außen gerundet, höchstens 100. */
      atReset: Span
      /** Wann es leer ist, nach außen auf Minuten gerundet; ohne `to` nur beim schnelleren Tempo. */
      empty?: { from: string; to?: string }
    }

export type Reach =
  | { reason: NoForecast }
  | { reason: 'few-tickets'; built: number }
  | {
      /** Gebaute Tickets zwischen der ersten und der letzten Messung. */
      built: number
      /** Prozentpunkte je Ticket, mit allem, was das Konto sonst verbraucht hat. */
      perTicket: Span
      /** Tickets, die der Rest noch trägt; ohne `to` ist nach oben nichts zu sagen. */
      left: { from: number; to?: number }
      open?: number
      /** Volle Fenster für alle offenen Tickets, auf Zehntel nach außen gerundet. */
      windows?: Span
    }

/** Stand und Prognose eines Fensters eines Abos. */
export interface QuotaState {
  account: string
  minutes: number
  group?: string
  used: number
  left: number
  resets?: string
  overage: boolean
  /** Die Messungen, aus denen gerechnet wird; `to` ist die jüngste. */
  basis: { count: number; from: string; to: string }
  /** Der Verbrauch ist ohne Zurücksetzen gefallen; gerechnet wird ab dort. */
  dropped: boolean
  forecast: Forecast
  reach: Reach
}

export interface Work {
  /** Jetzt, in Millisekunden; Messungen danach zählen nicht. */
  now: number
  /** Wann jedes gebaute Ticket gemergt wurde, je Ticket einmal. */
  built: readonly string[]
  /** Noch offene Tickets; ohne die Zahl fehlen die vollen Fenster. */
  open?: number
}

/** Älter gilt eine Messung als veraltet; zugleich die Länge des jüngsten Tempos. */
const RECENT = 2 * HOUR
const SHORTEST = 30 * MINUTE
/** Ab so vielen gebauten Tickets im Zeitraum gibt es eine Reichweite. */
export const FEWEST_TICKETS = 5
/** Die Quellen runden auf ganze Prozent. */
const ROUNDING = 0.5

/** Rechenfehler der Gleitkommazahlen sollen keine Stelle weiter runden. */
const TINY = 1e-9
const down = (value: number, step = 1): number => Math.floor(value * step + TINY) / step
const up = (value: number, step = 1): number => Math.ceil(value * step - TINY) / step

const atOf = (one: Measurement): number => Date.parse(one.at)

/** Ein Abschnitt mit mindestens einer Messung. */
interface Stretch {
  all: readonly Measurement[]
  first: Measurement
  last: Measurement
}

/** Punkte zwischen erster und letzter Messung, mit dem Rundungsfehler beider; Verbrauch wird nie negativ. */
function growth({ first, last }: Stretch): Span {
  const points = last.used - first.used
  return { from: Math.max(0, points - 2 * ROUNDING), to: Math.max(0, points + 2 * ROUNDING) }
}

const length = ({ first, last }: Stretch): number => atOf(last) - atOf(first)

function pace(stretch: Stretch): Span {
  const hours = length(stretch) / HOUR
  const { from, to } = growth(stretch)
  return { from: from / hours, to: to / hours }
}

function recentPace({ all, first, last }: Stretch): Span | { reason: 'too-short' | 'same' } {
  const start = all.find((one) => atOf(one) >= atOf(last) - RECENT)
  if (start === first) return { reason: 'same' }
  const part = { all, first: start ?? last, last }
  return length(part) < SHORTEST ? { reason: 'too-short' } : pace(part)
}

const isEmpty = (last: Measurement): boolean => last.used >= 100 || last.limited === true

/** Wann der Rest beim Tempo `rate` aufgebraucht ist; `undefined`, wenn nie. */
const emptyAt = (last: Measurement, rest: number, rate: number): number | undefined =>
  rate > 0 ? atOf(last) + (rest / rate) * HOUR : undefined

const onMinute = (moment: number, round: (value: number) => number): string => isoOf(round(moment / MINUTE) * MINUTE)

function projected(stretch: Stretch, resets: number): Forecast {
  const { last } = stretch
  const overall = pace(stretch)
  const recent = recentPace(stretch)
  const other = 'from' in recent ? recent : overall
  const slow = Math.min(overall.from, other.from)
  const fast = Math.max(overall.to, other.to)
  const hours = (resets - atOf(last)) / HOUR
  const least = Math.max(last.used, last.used - ROUNDING + slow * hours)
  const most = last.used + ROUNDING + fast * hours
  const paces = { overall, recent }
  if (most < 100) {
    // „Reicht“ und „100 %“ widersprächen sich.
    return { outcome: 'lasts', ...paces, atReset: { from: down(least), to: Math.min(99, up(most)) } }
  }
  const from = onMinute(emptyAt(last, 100 - last.used - ROUNDING, fast) ?? resets, down)
  if (least < 100) return { outcome: 'may-run-out', ...paces, atReset: { from: down(least), to: 100 }, empty: { from } }
  const to = onMinute(emptyAt(last, 100 - last.used + ROUNDING, slow) ?? resets, up)
  return { outcome: 'runs-out', ...paces, atReset: { from: 100, to: 100 }, empty: { from, to } }
}

/** Was jede Fortschreibung verbietet, auch wenn das Kontingent leer war. */
function outdated(last: Measurement, now: number): 'expired' | 'stale' | undefined {
  if (last.resets && now >= Date.parse(last.resets)) return 'expired'
  return now - atOf(last) > RECENT ? 'stale' : undefined
}

function tooFew(stretch: Stretch): 'one-measurement' | 'too-short' | undefined {
  if (stretch.all.length < 2) return 'one-measurement'
  return length(stretch) < SHORTEST ? 'too-short' : undefined
}

function forecastOf(stretch: Stretch, now: number): Forecast {
  const { last } = stretch
  const old = outdated(last, now)
  if (old) return { reason: old }
  if (isEmpty(last)) return { outcome: 'empty' }
  const few = tooFew(stretch)
  if (few) return { reason: few }
  return last.resets ? projected(stretch, Date.parse(last.resets)) : { reason: 'no-reset' }
}

function leftOf(last: Measurement, perTicket: Span): { from: number; to?: number } {
  if (isEmpty(last)) return { from: 0, to: 0 }
  const rest = 100 - last.used
  const from = down((rest - ROUNDING) / perTicket.to)
  return perTicket.from > 0 ? { from, to: down((rest + ROUNDING) / perTicket.from) } : { from }
}

function reachOf(stretch: Stretch, { now, built, open }: Work): Reach {
  const reason = outdated(stretch.last, now) ?? tooFew(stretch)
  if (reason) return { reason }
  const [from, to] = [atOf(stretch.first), atOf(stretch.last)]
  const count = built.filter((time) => Date.parse(time) > from && Date.parse(time) <= to).length
  if (count < FEWEST_TICKETS) return { reason: 'few-tickets', built: count }
  const points = growth(stretch)
  const perTicket = { from: points.from / count, to: points.to / count }
  const windows = (tickets: number): Span => ({
    from: down((tickets * perTicket.from) / 100, 10),
    to: up((tickets * perTicket.to) / 100, 10)
  })
  return {
    built: count,
    perTicket,
    left: leftOf(stretch.last, perTicket),
    ...(open !== undefined && { open, windows: windows(open) })
  }
}

function stateOf(all: readonly Measurement[], work: Work): QuotaState[] {
  const stretches = stretchesOf(periodsOf(all).at(-1) ?? [])
  const current = stretches.at(-1) ?? []
  const [first, last] = [current[0], current.at(-1)]
  if (!first || !last) return []
  const stretch = { all: current, first, last }
  return [
    {
      account: last.account,
      minutes: last.minutes,
      ...(last.group && { group: last.group }),
      used: last.used,
      left: 100 - last.used,
      ...(last.resets && { resets: last.resets }),
      overage: last.overage === true,
      basis: { count: current.length, from: first.at, to: last.at },
      dropped: stretches.length > 1,
      forecast: forecastOf(stretch, work.now),
      reach: reachOf(stretch, work)
    }
  ]
}

/** Je Abo und Fenster ein Stand, geordnet nach Abo, Länge des Fensters und Modellgruppe. */
export function quotaForecast(quota: { measurements: readonly Measurement[] }, work: Work): QuotaState[] {
  const known = quota.measurements.filter((one) => atOf(one) <= work.now)
  return windowsOf(known).flatMap((all) => stateOf(all, work))
}
