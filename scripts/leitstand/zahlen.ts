/**
 * Zahlen, Zeiten und Reihenfolgen, die auf jedem Rechner gleich sind: deutsch und in UTC, von Hand geschrieben. `Intl` und
 * `localeCompare` hingen an der Fassung der Sprachdaten, die das jeweilige Node mitbringt.
 */

/** Eine Stunde in Millisekunden. */
export const HOUR = 3_600_000

/** So weit dürfen zwei Uhren auseinanderliegen; eine Meldung, die weiter in der Zukunft liegt, sagt nichts über ihr Alter. */
const CLOCK_SKEW = 900_000
export const isAhead = (moment: number, now: number): boolean => moment - now > CLOCK_SKEW

/** `1.500`, `4,8`, `57`: mit `places` Stellen, `fixed` auch dann, wenn dort Nullen stehen. */
export function number(value: number, places = 0, fixed = false): string {
  const [whole = '', rest = ''] = value.toFixed(places).split('.')
  const digits = fixed ? rest : rest.replace(/0+$/u, '')
  return whole.replace(/\B(?=(?:\d{3})+$)/gu, '.') + (digits && `,${digits}`)
}

/** `505 $`, `1.118,40 $`. */
export const usd = (value: number): string => `${number(value, Number.isInteger(value) ? 0 : 2, true)} $`

/** `05.01.2026, 10:30 UTC` */
export function dayAndTime(iso: string): string {
  const [date = '', time = ''] = new Date(iso).toISOString().split('T')
  return `${date.split('-').toReversed().join('.')}, ${time.slice(0, 5)} UTC`
}

/** Anteil in Prozent, ungerundet; ohne Ganzes 0. */
export const share = (part: number, of: number): number => (of > 0 ? (part / of) * 100 : 0)

/** Anteil in ganzen Prozent; `100` heißt wirklich alles, darum steht 99 auch für 99,9. */
export const wholeShare = (part: number, of: number): number =>
  part < of ? Math.min(99, Math.round(share(part, of))) : Math.round(share(part, of))

export const byText = (a: string, b: string): number => Number(a > b) - Number(a < b)

const plain = (name: string): string => name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
/** Nach dem Alphabet, Umlaute bei ihrem Grundbuchstaben und Groß wie Klein; bei Gleichstand nach den Zeichen selbst. */
export const byName = (a: string, b: string): number => byText(plain(a), plain(b)) || byText(a, b)
