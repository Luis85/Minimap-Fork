/**
 * Messungen des Kontingents und Kosten je Sitzung, wie sie in `lauf.json` stehen: das Schema, das Anfügen in fester
 * Reihenfolge und das Verdichten alter Messungen. Gleiche Eingaben ergeben dieselbe Datei; keine Uhr, keine Locale.
 */
import * as v from 'valibot'

export const MINUTE = 60_000
export const HOUR = 60 * MINUTE

const TIME = 'Zeitpunkt mit Zone wie 2026-01-05T10:30:00Z'
const PERCENT = 'ganze Prozent von 0 bis 100'
const MINUTES = 'Länge des Fensters in Minuten, höchstens ein Jahr'
const USD = 'Zahl von 0 bis 1000000000'
const ACCOUNT = 'Name des Abos, höchstens 60 Zeichen und keine Adresse'
const VERSION = 'Fassung 1'
const FLAG = 'true oder false'

const ZONED = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?(?:Z|[+-]\d\d:\d\d)$/u

/** Bis hier hat ein Jahr vier Stellen; danach schriebe `isoOf` etwas, das niemand mehr liest. */
const LATEST = Date.parse('9999-12-31T23:00:00Z')

/** Den 30. Februar nimmt `Date.parse` an und meint den 2. März. */
const isRealDay = (day: string): boolean => new Date(`${day}T00:00:00Z`).toISOString().startsWith(day)

/** Millisekunden seit 1970; ohne Zone hinge der Zeitpunkt am Rechner und gilt darum als unlesbar. */
export function momentOf(value: unknown): number | undefined {
  if (typeof value !== 'string' || !ZONED.test(value)) return undefined
  const moment = Date.parse(value)
  // NaN fällt durch beide Vergleiche.
  return moment >= 0 && moment <= LATEST && isRealDay(value.slice(0, 10)) ? moment : undefined
}

/** `2026-01-05T10:30:00Z`, auf die Sekunde abgerundet. */
export const isoOf = (moment: number): string => `${new Date(moment).toISOString().slice(0, 19)}Z`

const time = v.pipe(
  v.string(TIME),
  v.check((value) => momentOf(value) !== undefined, TIME)
)
const label = v.pipe(v.string(ACCOUNT), v.regex(/^[^@\p{Cc}\p{Cf}]{1,60}$/u, ACCOUNT))

/** Eine Messung; der Leser prüft damit, bevor etwas in die Datei kommt, das sie danach unlesbar macht. */
export const measurementSchema = v.looseObject(
  {
    /** Wie das Abo auf der Seite heißt, etwa „Claude“; zwei Abos eines Anbieters brauchen zwei Namen. */
    account: label,
    /** Länge des Fensters: 300 oder 10080. */
    minutes: v.pipe(v.number(MINUTES), v.integer(MINUTES), v.minValue(1, MINUTES), v.maxValue(527_040, MINUTES)),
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

const usd = v.pipe(v.number(USD), v.minValue(0, USD), v.maxValue(1e9, USD))
export const isAmount = (value: unknown): value is number => v.is(usd, value)

const cost = v.looseObject(
  {
    /** `sessionKey` der Sitzung, nie ihre Kennung selbst. */
    session: v.pipe(v.string('Text'), v.minLength(1, 'Text, nicht leer')),
    at: time,
    /** Zu Listenpreisen, seit Beginn der Sitzung. */
    usd,
    /** Kennung des Fachbereichs, dem die Sitzung beim Eintragen gehörte. */
    department: v.nullish(v.string('Text'))
  },
  'Objekt'
)

/** Das Feld `quota` in `lauf.json`. */
export const quotaSchema = v.looseObject(
  {
    version: v.literal(1, VERSION),
    measurements: v.nullish(v.array(measurementSchema, 'Liste'), []),
    costs: v.nullish(v.array(cost, 'Liste'), [])
  },
  'Objekt'
)

/** Ob ein Abo so heißen darf. */
export const isAccount = (name: string): boolean => v.is(label, name)

export type Measurement = v.InferOutput<typeof measurementSchema>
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
  const { account, minutes, group, at, used, resets, limited: _limited, overage: _overage, ...rest } = best
  // Immer dieselbe Folge der Felder: Sonst änderte sich die Datei beim nächsten Schreiben, ohne dass etwas neu ist.
  const named = { account, minutes, ...(group && { group }), at, used, ...(resets && { resets }) }
  return [{ ...named, ...flag('limited'), ...flag('overage'), ...rest }]
}

/** Die Messungen je Abo und Fenster in fester Reihenfolge, nach der Zeit und je Minute und Zurücksetzen eine. */
export function windowsOf(measurements: readonly Measurement[]): Measurement[][] {
  const sorted = measurements.toSorted(
    (a, b) =>
      byWindow(a, b) ||
      atOf(a) - atOf(b) ||
      resetOf(a) - resetOf(b) ||
      a.used - b.used ||
      compare(a.resets ?? '', b.resets ?? '')
  )
  return grouped(sorted, (one) => JSON.stringify([one.account, one.minutes, one.group ?? ''])).map((all) =>
    grouped(all, (one) => `${Math.floor(atOf(one) / MINUTE)} ${resetOf(one)}`).flatMap(merged)
  )
}

/** Ohne `Math.max(...)`: Das bricht bei sehr langen Listen ab. */
const lastAt = (all: readonly Measurement[]): number => all.reduce((latest, one) => Math.max(latest, atOf(one)), 0)

/** So viele Minuten darf dasselbe Zurücksetzen schwanken; die kürzesten Fenster sind Stunden auseinander. */
const NEAR = [0, -1, 1, -2, 2]

/** Bis wann ein Zeitraum etwas über das Konto sagt: Nach dem Zurücksetzen kann nur noch eine alte Antwort kommen. */
const validUntil = (period: readonly Measurement[]): number => {
  const resets = period[0]?.resets
  return resets ? Math.min(lastAt(period), Date.parse(resets)) : lastAt(period)
}

/**
 * Die Messungen eines Fensters, nach der Zeit geordnet, geteilt nach dem Zurücksetzen; der jüngste Zeitraum zuletzt. Es
 * zählt der Abstand zur ersten Messung des Zeitraums, denn die bleibt beim Verdichten stehen.
 */
export function periodsOf(all: readonly Measurement[]): Measurement[][] {
  const periods = new Map<number, Measurement[]>()
  for (const one of all) {
    const reset = resetOf(one)
    const known = NEAR.map((offset) => periods.get(reset + offset)).find(Boolean)
    if (known) known.push(one)
    else periods.set(reset, [one])
  }
  return [...periods.values()].toSorted((a, b) => validUntil(a) - validUntil(b))
}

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
    all.reduce((top, one) => (one.used > top.used ? one : top))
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
