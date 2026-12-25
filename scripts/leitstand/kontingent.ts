/**
 * Messungen des Kontingents und Kosten je Sitzung, wie sie in `lauf.json` stehen: das Schema, das Anfügen in fester
 * Reihenfolge und das Verdichten alter Messungen. Gleiche Eingaben ergeben dieselbe Datei; keine Uhr, keine Locale.
 */
import * as v from 'valibot'

export const MINUTE = 60_000
export const HOUR = 60 * MINUTE

const TIME = 'Zeitpunkt mit Zone wie 2026-01-05T10:30:00Z'
const PERCENT = 'ganze Prozent von 0 bis 100'
const MINUTES = 'Länge des Fensters in Minuten'
const USD = 'Zahl ab 0'
const ACCOUNT = 'Name des Abos, höchstens 60 Zeichen und keine Adresse'
const VERSION = 'Fassung 1'
const FLAG = 'true oder false'

const ZONED = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?(?:Z|[+-]\d\d:\d\d)$/u

/** Millisekunden seit 1970; ohne Zone hinge der Zeitpunkt am Rechner und gilt darum als unlesbar. */
export function momentOf(value: unknown): number | undefined {
  if (typeof value !== 'string' || !ZONED.test(value)) return undefined
  const moment = Date.parse(value)
  return Number.isNaN(moment) ? undefined : moment
}

/** `2026-01-05T10:30:00Z`, auf die Sekunde abgerundet. */
export const isoOf = (moment: number): string => `${new Date(moment).toISOString().slice(0, 19)}Z`

const time = v.pipe(
  v.string(TIME),
  v.check((value) => momentOf(value) !== undefined, TIME)
)
const label = v.pipe(v.string(ACCOUNT), v.regex(/^[^@\p{Cc}\p{Cf}]{1,60}$/u, ACCOUNT))

const measurement = v.looseObject(
  {
    /** Wie das Abo auf der Seite heißt, etwa „Claude“; zwei Abos eines Anbieters brauchen zwei Namen. */
    account: label,
    /** Länge des Fensters: 300 oder 10080. */
    minutes: v.pipe(v.number(MINUTES), v.integer(MINUTES), v.minValue(1, MINUTES)),
    /** Fenster einer Modellgruppe, etwa „Opus“. */
    group: v.nullish(label),
    at: time,
    /** Ganze Prozent, wie die Quellen sie nennen: Der Fehler ist damit höchstens ein halber Punkt. */
    used: v.pipe(v.number(PERCENT), v.integer(PERCENT), v.minValue(0, PERCENT), v.maxValue(100, PERCENT)),
    resets: v.nullish(time),
    /** Der Anbieter lehnt ab; das kann schon knapp unter 100 % sein. */
    limited: v.nullish(v.boolean(FLAG)),
    /** Es läuft über zusätzlich gekauftes Kontingent. */
    overage: v.nullish(v.boolean(FLAG))
  },
  'Objekt'
)

const cost = v.looseObject(
  {
    /** `sessionKey` der Sitzung, nie ihre Kennung selbst. */
    session: v.pipe(v.string('Text'), v.minLength(1, 'Text, nicht leer')),
    at: time,
    /** Zu Listenpreisen, seit Beginn der Sitzung. */
    usd: v.pipe(v.number(USD), v.minValue(0, USD))
  },
  'Objekt'
)

/** Das Feld `quota` in `lauf.json`. */
export const quotaSchema = v.looseObject(
  {
    version: v.literal(1, VERSION),
    measurements: v.nullish(v.array(measurement, 'Liste'), []),
    costs: v.nullish(v.array(cost, 'Liste'), [])
  },
  'Objekt'
)

export type Measurement = v.InferOutput<typeof measurement>
export type Cost = v.InferOutput<typeof cost>
export type Quota = v.InferOutput<typeof quotaSchema>

const compare = (a: string | number, b: string | number): number => Number(a > b) - Number(a < b)
const atOf = (one: Measurement): number => Date.parse(one.at)
/** Quellen nennen dasselbe Zurücksetzen um Sekunden verschieden; verglichen wird die Minute. */
const resetOf = (one: Measurement): number => (one.resets ? Math.round(Date.parse(one.resets) / MINUTE) : 0)

const byWindow = (a: Measurement, b: Measurement): number =>
  compare(a.account, b.account) || compare(a.minutes, b.minutes) || compare(a.group ?? '', b.group ?? '')

function grouped<T>(items: readonly T[], keyOf: (item: T) => string | number): T[][] {
  const groups = new Map<string | number, T[]>()
  for (const item of items) {
    const key = keyOf(item)
    const group = groups.get(key)
    if (group) group.push(item)
    else groups.set(key, [item])
  }
  return [...groups.values()]
}

/** Dieselbe Minute: Verbrauch steigt nur, darum gilt der höchste Wert; der niedrigere stammt aus einer älteren Antwort. */
function merged(same: readonly Measurement[]): Measurement[] {
  const [best] = same.toSorted((a, b) => b.used - a.used || atOf(b) - atOf(a))
  if (!best) return []
  const flag = (name: 'limited' | 'overage') => (same.some((one) => one[name]) ? { [name]: true } : {})
  return [{ ...best, ...flag('limited'), ...flag('overage') }]
}

/** Die Messungen je Abo und Fenster in fester Reihenfolge, nach der Zeit und je Minute und Zurücksetzen eine. */
export function windowsOf(measurements: readonly Measurement[]): Measurement[][] {
  const sorted = measurements.toSorted(
    (a, b) => byWindow(a, b) || atOf(a) - atOf(b) || resetOf(a) - resetOf(b) || a.used - b.used
  )
  return grouped(sorted, (one) => JSON.stringify([one.account, one.minutes, one.group ?? ''])).map((all) =>
    grouped(all, (one) => `${Math.floor(atOf(one) / MINUTE)} ${resetOf(one)}`).flatMap(merged)
  )
}

/** Die Messungen eines Fensters bis zum jeweiligen Zurücksetzen; die mit der jüngsten Messung zuletzt. */
export const periodsOf = (all: readonly Measurement[]): Measurement[][] =>
  grouped(all, resetOf).toSorted((a, b) => lastAt(a) - lastAt(b))

const lastAt = (all: readonly Measurement[]): number => Math.max(...all.map(atOf))

/** So viele Punkte darf ein Wert fallen, ohne dass neu gezählt wird: Zwei Sitzungen melden leicht versetzt. */
const FLICKER = 1

/** Teilt, wo der Verbrauch ohne Zurücksetzen gefallen ist; ein Tempo gilt nur innerhalb eines Abschnitts. */
export function stretchesOf(period: readonly Measurement[]): Measurement[][] {
  const stretches: Measurement[][] = []
  let current: Measurement[] = []
  let top = 0
  for (const one of period) {
    if (!current.length || top - one.used > FLICKER) {
      current = []
      stretches.push(current)
      top = one.used
    }
    current.push(one)
    top = Math.max(top, one.used)
  }
  return stretches
}

/** So lange zurück bleibt jede Messung: die zwei Stunden, aus denen das jüngste Tempo kommt, und eine dazu. */
const DENSE = 3 * HOUR
/** So viele vergangene Zeiträume je Fenster bleiben stehen. */
const PAST = 12

/** Ältere Messungen: je Stunde die letzte, dazu Anfang und Höchststand jedes Abschnitts, damit kein Rückgang verschwindet. */
function thinned(period: readonly Measurement[]): Measurement[] {
  const from = lastAt(period) - DENSE
  const old = period.filter((one) => atOf(one) < from)
  const hourly = grouped(old, (one) => Math.floor(atOf(one) / HOUR)).map((hour) => hour.at(-1))
  const marks = stretchesOf(period).flatMap((all) => [
    all[0],
    all.find(({ used }) => used === Math.max(...all.map((one) => one.used)))
  ])
  const kept = new Set([...hourly, ...marks])
  return period.filter((one) => atOf(one) >= from || kept.has(one))
}

const ends = (period: readonly Measurement[]): Measurement[] =>
  period.filter((_, index) => index === 0 || index === period.length - 1)

/** Die feste Regel, nach der die Datei klein bleibt; sie hängt nur an den Messungen, nie an der Uhr. */
function condensed(all: readonly Measurement[]): Measurement[] {
  const periods = periodsOf(all)
  const current = periods.pop() ?? []
  return [...periods.slice(-PAST).flatMap(ends), ...thinned(current)]
}

const latestCosts = (costs: readonly Cost[]): Cost[] =>
  grouped(
    costs.toSorted(
      (a, b) => compare(a.session, b.session) || Date.parse(a.at) - Date.parse(b.at) || compare(a.usd, b.usd)
    ),
    ({ session }) => session
  ).flatMap((all) => all.slice(-1))

/** Fügt an, fasst zusammen und verdichtet. Dieselben Messungen noch einmal ändern nichts. */
export function addToQuota(
  before: Quota | null | undefined,
  { measurements, costs }: { measurements: readonly Measurement[]; costs: readonly Cost[] }
): Quota {
  return {
    ...before,
    version: 1,
    measurements: windowsOf([...(before?.measurements ?? []), ...measurements]).flatMap(condensed),
    costs: latestCosts([...(before?.costs ?? []), ...costs])
  }
}
