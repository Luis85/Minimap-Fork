/**
 * Rechnet aus den Messungen des Kontingents Stand, Tempo, Prognose und Reichweite. Reine Funktionen mit übergebener Zeit;
 * was sich nicht rechnen lässt, trägt einen Grund aus einer festen Liste. Die Sätze dazu baut `kontingent-text.ts`.
 */
import { isoOf, type Measurement, MINUTE, momentOf, periodsOf, stretchesOf, windowsOf } from './kontingent.ts'
import { HOUR } from './zahlen.ts'

export interface Span {
  from: number
  to: number
}

/**
 * Warum es keine Prognose gibt: veraltet, Fenster vorbei, zwei Konten unter einem Namen, zu wenig Messungen oder kein
 * Zurücksetzen bekannt.
 */
export type NoForecast = 'stale' | 'expired' | 'mixed' | 'one-measurement' | 'too-short' | 'no-reset'

export type Forecast =
  | {
      reason: NoForecast
      /** Bis zur letzten Messung reichte es nicht; ohne eine neuere gilt das weiter. */
      before?: 'runs-out'
    }
  /** Nichts mehr übrig, bis es sich zurücksetzt; bei `used` unter 100 lehnt der Anbieter schon vorher ab. */
  | { outcome: 'empty' }
  | {
      /** `lasts`: reicht auch beim schnelleren Tempo; `runs-out`: reicht auch beim langsameren nicht. */
      outcome: 'lasts' | 'may-run-out' | 'runs-out'
      /** Prozentpunkte je Stunde über alle Messungen seit dem Zurücksetzen. */
      overall: Span
      /**
       * Dasselbe für die zwei Stunden bis zur letzten Messung, ab der ersten Messung darin (`since`); `same`: Mehr als
       * diese gibt es nicht.
       */
      recent: (Span & { since: string }) | { reason: 'too-short' | 'same' }
      /** Stunden, die gemessen sind, und Stunden, über die hochgerechnet wird: bis es leer ist, sonst bis zum Zurücksetzen. */
      hours: { measured: number; ahead: number }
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

/** Ab welchem Teil der Woche nichts Neues beginnt. */
export interface WeekLimit {
  /** In Prozent des Fensters. */
  share: number
  /** Jemand hat sie eingetragen; sonst ist es nur die Vorgabe. */
  isAgreed: boolean
}

/** Wie es um die Grenze steht, ab der nichts Neues beginnt. */
interface QuotaLimit extends WeekLimit {
  /**
   * `reached`: schon erreicht; `ahead`: auch beim langsameren Tempo vor dem Zurücksetzen; `possible`: nur beim schnelleren;
   * `clear`: bis zum Zurücksetzen nicht; `unknown`: ohne Prognose nicht zu sagen; `unmeasured`: Seit dem Zurücksetzen hat niemand
   * gemessen.
   */
  state: 'reached' | 'ahead' | 'possible' | 'clear' | 'unknown' | 'unmeasured'
  /** Wann sie frühestens erreicht ist, auf Minuten abgerundet; nur bei `ahead` und `possible`. */
  from?: string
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
  /** Nur bei Fenstern einer Woche. */
  limit?: QuotaLimit
}

interface Work {
  /** Jetzt, in Millisekunden; Messungen danach zählen nicht. */
  now: number
  /** Wann jedes gebaute Ticket gemergt wurde, mit Zone und je Ticket einmal. */
  built: readonly string[]
  /** Noch offene Tickets; ohne die Zahl fehlen die vollen Fenster. */
  open?: number
  weekLimit?: WeekLimit
}

const WEEK = 10_080

/** Älter gilt eine Messung als veraltet; zugleich die Länge des jüngsten Tempos. */
const RECENT = 2 * HOUR
const SHORTEST = 30 * MINUTE
/** Ab so vielen gebauten Tickets im Zeitraum gibt es eine Reichweite. */
export const FEWEST_TICKETS = 5
/** Die Quellen runden auf ganze Prozent. */
const ROUNDING = 0.5

/** Rechenfehler der Gleitkommazahlen sollen keine Stelle weiter runden. */
const TINY = 1e-9
/** Runden nach außen: Eine Spanne wird dabei nie enger. */
export const down = (value: number, step = 1): number => Math.floor(value * step + TINY) / step
export const up = (value: number, step = 1): number => Math.ceil(value * step - TINY) / step

const atOf = (one: Measurement): number => Date.parse(one.at)

/** Ein Abschnitt mit mindestens einer Messung. */
interface Stretch {
  all: readonly Measurement[]
  first: Measurement
  last: Measurement
}

/** So weit kann der wahre Wert über dem gemessenen liegen; 100 heißt voll, darum steht 99 auch für 99,9. */
const above = ({ used }: Measurement): number => (used === 99 ? 1 : ROUNDING)

/** Punkte zwischen erster und letzter Messung, mit dem Rundungsfehler beider; Verbrauch wird nie negativ. */
function growth({ first, last }: Stretch): Span {
  const points = last.used - first.used
  return { from: Math.max(0, points - 2 * ROUNDING), to: points + ROUNDING + above(last) }
}

const length = ({ first, last }: Stretch): number => atOf(last) - atOf(first)

function pace(stretch: Stretch): Span {
  const hours = length(stretch) / HOUR
  const { from, to } = growth(stretch)
  return { from: from / hours, to: to / hours }
}

function recentPace({ all, first, last }: Stretch): (Span & { since: string }) | { reason: 'too-short' | 'same' } {
  const start = all.find((one) => atOf(one) >= atOf(last) - RECENT) ?? last
  if (start === first) return { reason: 'same' }
  const part = { all, first: start, last }
  return length(part) < SHORTEST ? { reason: 'too-short' } : { ...pace(part), since: start.at }
}

const isEmpty = (last: Measurement): boolean => last.used >= 100 || last.limited === true

/** Wann der Rest beim Tempo `rate` aufgebraucht ist; `undefined`, wenn nie. */
const emptyAt = (last: Measurement, rest: number, rate: number): number | undefined =>
  rate > 0 ? atOf(last) + (rest / rate) * HOUR : undefined

const onMinute = (moment: number, round: (value: number) => number): string => isoOf(round(moment / MINUTE) * MINUTE)

/** Das langsamere und das schnellere Tempo, aus allen Messungen und den jüngsten. */
function paces({ overall, recent }: { overall: Span; recent: Span | { reason: string } }) {
  const other = 'from' in recent ? recent : overall
  return { slow: Math.min(overall.from, other.from), fast: Math.max(overall.to, other.to) }
}

function projected(stretch: Stretch, resets: number): Exclude<Forecast, { reason: NoForecast }> {
  const { last } = stretch
  const overall = pace(stretch)
  const recent = recentPace(stretch)
  const { slow, fast } = paces({ overall, recent })
  const hours = (resets - atOf(last)) / HOUR
  const least = Math.max(last.used, last.used - ROUNDING + slow * hours)
  const most = last.used + above(last) + fast * hours
  const until = (moment: number) => ({ measured: length(stretch) / HOUR, ahead: (moment - atOf(last)) / HOUR })
  const base = { overall, recent, hours: until(resets) }
  if (most < 100) {
    // „Reicht“ und „100 %“ widersprächen sich.
    return { outcome: 'lasts', ...base, atReset: { from: down(least), to: Math.min(99, up(most)) } }
  }
  const from = onMinute(emptyAt(last, 100 - last.used - above(last), fast) ?? resets, down)
  if (least < 100) return { outcome: 'may-run-out', ...base, atReset: { from: down(least), to: 100 }, empty: { from } }
  const to = onMinute(emptyAt(last, 100 - last.used + ROUNDING, slow) ?? resets, up)
  return {
    outcome: 'runs-out',
    ...base,
    hours: until(Date.parse(to)),
    atReset: { from: 100, to: 100 },
    empty: { from, to }
  }
}

/**
 * Ob sich das Fenster seit der letzten Messung zurückgesetzt hat. Nennt die Quelle keinen Zeitpunkt, ist es spätestens nach
 * seiner ganzen Länge geschehen.
 */
const isOver = (last: Measurement, now: number): boolean =>
  now >= (last.resets ? Date.parse(last.resets) : atOf(last) + last.minutes * MINUTE)

/** Was jede Fortschreibung verbietet. */
function outdated(last: Measurement, now: number): 'expired' | 'stale' | undefined {
  if (last.resets && now >= Date.parse(last.resets)) return 'expired'
  return now - atOf(last) > RECENT ? 'stale' : undefined
}

function tooFew(stretch: Stretch): 'one-measurement' | 'too-short' | undefined {
  if (stretch.all.length < 2) return 'one-measurement'
  return length(stretch) < SHORTEST ? 'too-short' : undefined
}

/**
 * Meldet ein anderes, noch laufendes Zurücksetzen auch lange nach Beginn dieses Zeitraums Werte, sind es zwei Konten.
 * Kurz überschneiden sich beide auch bei einem: wenn der Anbieter vorzeitig zurücksetzt und eine Antwort spät kommt.
 */
function isMixed(periods: readonly (readonly Measurement[])[]): boolean {
  const start = periods.at(-1)?.[0]
  if (!start?.resets) return false
  return periods
    .slice(0, -1)
    .some((other) =>
      other.some((one) => one.resets && atOf(one) < Date.parse(one.resets) && atOf(one) - atOf(start) >= SHORTEST)
    )
}

function forecastOf(stretch: Stretch, mixed: boolean, now: number): Forecast {
  const { last } = stretch
  // Leer bleibt leer, bis es sich zurücksetzt: Dann misst oft niemand mehr, und das Schweigen wäre sonst Entwarnung.
  if (isEmpty(last) && !isOver(last, now)) return { outcome: 'empty' }
  const old = outdated(last, now)
  if (old === 'expired') return { reason: old }
  const known = mixed ? { reason: 'mixed' as const } : fromPace(stretch)
  if (!old) return known
  return { reason: old, ...('outcome' in known && known.outcome === 'runs-out' && { before: known.outcome }) }
}

function fromPace(stretch: Stretch): Forecast {
  const { last } = stretch
  const few = tooFew(stretch)
  if (few) return { reason: few }
  return last.resets ? projected(stretch, Date.parse(last.resets)) : { reason: 'no-reset' }
}

/**
 * Wie das Fenster zur Grenze steht. Verbrauch fällt nicht: Einmal erreicht, gilt sie bis zum Zurücksetzen, auch ohne neue Messung.
 * Ebenso eine Warnung: Dass niemand mehr misst, entkräftet sie nicht. Nur „bis dahin nicht“ gilt bei alter Messung nicht mehr.
 */
function limitOf(stretch: Stretch, mixed: boolean, week: WeekLimit, now: number): QuotaLimit {
  const { last } = stretch
  const { share } = week
  if (isOver(last, now)) return { ...week, state: 'unmeasured' }
  if (last.used >= share || isEmpty(last)) return { ...week, state: 'reached' }
  const forecast = fromPace(stretch)
  if (mixed || !('atReset' in forecast)) return { ...week, state: 'unknown' }
  const limit = aheadOf(last, forecast, week)
  return limit.state === 'clear' && outdated(last, now) ? { ...week, state: 'unknown' } : limit
}

/** Ob und wann die Prognose die Grenze vor dem Zurücksetzen erreicht. */
function aheadOf(last: Measurement, forecast: ReturnType<typeof projected>, week: WeekLimit): QuotaLimit {
  const { share } = week
  if (!('atReset' in forecast) || forecast.atReset.to < share) return { ...week, state: 'clear' }
  const { atReset } = forecast
  const first = emptyAt(last, Math.max(0, share - last.used - above(last)), paces(forecast).fast) ?? atOf(last)
  return { ...week, state: atReset.from >= share ? 'ahead' : 'possible', from: onMinute(first, down) }
}

function leftOf(last: Measurement, perTicket: Span): { from: number; to?: number } {
  if (isEmpty(last)) return { from: 0, to: 0 }
  const rest = 100 - last.used
  const from = down((rest - above(last)) / perTicket.to)
  return perTicket.from > 0 ? { from, to: down((rest + ROUNDING) / perTicket.from) } : { from }
}

function reachOf(stretch: Stretch, mixed: boolean, { now, built, open }: Work): Reach {
  const reason = outdated(stretch.last, now) ?? (mixed ? 'mixed' : tooFew(stretch))
  if (reason) return { reason }
  const [from, to] = [atOf(stretch.first), atOf(stretch.last)]
  const count = built.filter((time) => {
    const moment = momentOf(time)
    return moment !== undefined && moment > from && moment <= to
  }).length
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

/** Verbrauch fällt nicht: Ein etwas niedrigerer Wert kommt aus einer älteren Antwort, es gilt der höchste bis dahin. */
function rising(all: readonly Measurement[]): Measurement[] {
  let top = 0
  return all.map((one) => {
    top = Math.max(top, one.used)
    return { ...one, used: top }
  })
}

function stateOf(all: readonly Measurement[], work: Work): QuotaState[] {
  const periods = periodsOf(all)
  const mixed = isMixed(periods)
  const stretches = stretchesOf(periods.at(-1) ?? [])
  const current = rising(stretches.at(-1) ?? [])
  const [first, last] = [current[0], current.at(-1)]
  if (!first || !last) return []
  const stretch = { all: current, first, last }
  const forecast = forecastOf(stretch, mixed, work.now)
  const { weekLimit } = work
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
      forecast,
      reach: reachOf(stretch, mixed, work),
      ...(weekLimit !== undefined && last.minutes === WEEK && { limit: limitOf(stretch, mixed, weekLimit, work.now) })
    }
  ]
}

/** Je Abo und Fenster ein Stand, geordnet nach Abo, Länge des Fensters und Modellgruppe. */
export function quotaForecast(quota: { measurements: readonly Measurement[] }, work: Work): QuotaState[] {
  const known = quota.measurements.filter((one) => atOf(one) <= work.now)
  return windowsOf(known).flatMap((all) => stateOf(all, work))
}
