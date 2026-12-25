/**
 * Macht aus einzelnen Zeitpunkten Spuren: wie lange ein Paket, ein Befund oder eine Frage in welchem Zustand war. Reine
 * Rechnung ohne Wissen darüber, was die Zustände bedeuten.
 */
import { RULES } from './prozess-schwellen.ts'

/** Ein Aufenthalt in einem Zustand. */
interface Stay<S extends string> {
  state: S
  from: number
  /** Fehlt, solange er andauert. */
  to?: number
  /** War schon so, als es zum ersten Mal zu sehen war: `from` heißt dann „mindestens seit“. */
  early: boolean
  /** Kam aus einem anderen Zustand oder tauchte unter Beobachtung auf; nur das ist ein Zugang. */
  came: boolean
}

export interface Track<S extends string> {
  id: string
  stays: Stay<S>[]
  /** Ob es am Ende noch dasteht; was fehlt, zählt nirgends als wartend. */
  present: boolean
}

export interface Point<S extends string> {
  at: number
  /** Was hier neu dasteht, war womöglich schon lange vorher so. */
  late: boolean
  states: ReadonlyMap<string, S>
}

/** Trägt ein, dass etwas zu diesem Zeitpunkt in `state` war; derselbe Zustand läuft weiter, ein anderer beendet ihn. */
function enter<S extends string>({ stays }: Track<S>, state: S, from: number, early: boolean): void {
  const current = stays.at(-1)
  if (current?.state === state) return
  if (current) current.to = from
  stays.push({ state, from, early, came: !early || !!current })
}

/**
 * Die Spuren über alle Zeitpunkte. Fehlt eine Kennung zwischendurch, läuft ihr Aufenthalt weiter: Sie ist nicht gegangen
 * und kommt darum auch nicht neu an. Erst ein anderer Zustand beendet ihn.
 */
export function tracksOf<S extends string>(points: readonly Point<S>[]): Track<S>[] {
  const tracks = new Map<string, Track<S>>()
  const last = points.at(-1)?.states
  for (const [index, { at, late, states }] of points.entries())
    for (const [id, state] of states) {
      const track = tracks.get(id) ?? { id, stays: [], present: !!last?.has(id) }
      tracks.set(id, track)
      enter(track, state, at, index === 0 || late)
    }
  return [...tracks.values()]
}

/** Etwas, das gerade wartet. */
export interface Waiting {
  id: string
  since: number
  /** `since` ist nur, seit wann es zu sehen ist. */
  atLeast: boolean
}

/** Dauern in Millisekunden, aufsteigend; einen Median gibt es erst ab drei Werten. */
export interface Spread {
  values: number[]
  median?: number
}

export function spreadOf(values: readonly number[]): Spread {
  const sorted = values.toSorted((a, b) => a - b)
  if (sorted.length < RULES.fewestValues) return { values: sorted }
  const upper = sorted[Math.floor(sorted.length / 2)] ?? 0
  const lower = sorted[Math.ceil(sorted.length / 2) - 1] ?? 0
  return { values: sorted, median: (lower + upper) / 2 }
}

/** Eine Stelle, an der etwas liegt: eine Stufe oder ein Grund zu warten. */
export interface Spot {
  /** Das am längsten Wartende zuerst; bei gleicher Zeit nach Kennung. */
  waiting: Waiting[]
  /** Zu- und Abgang seit dem Beginn des Fensters. */
  entered: number
  left: number
  /** Wie lange es dauerte bei allem, das ankam und wieder ging. */
  dwell: Spread
  /** So viele gingen, deren Ankunft nicht zu sehen war; ihre Dauer ist unbekannt. */
  unknownStart: number
  /** Ob seit der Ankunft des am längsten Wartenden mehr kam als ging. */
  grows: boolean
}

const byAge = (a: Waiting, b: Waiting): number => a.since - b.since || (a.id < b.id ? -1 : 1)

/** Alles, was je im Zustand `state` war; `since` ist der Beginn des Fensters für Zu- und Abgang. */
export function spotOf<S extends string>(tracks: readonly Track<S>[], state: S, since: number): Spot {
  const stays = tracks.flatMap((track) => track.stays.filter((one) => one.state === state))
  const waiting = tracks
    .flatMap(({ id, present, stays: all }) => {
      const now = all.at(-1)
      return present && now?.state === state ? [{ id, since: now.from, atLeast: now.early }] : []
    })
    .toSorted(byAge)
  const done = stays.flatMap(({ from, to, early }) => (to === undefined ? [] : [{ from, to, early }]))
  const oldest = waiting[0]?.since ?? Infinity
  // Seit damals ging, wer inzwischen anderswo steht; was verschwand, zählt weder als Zu- noch als Abgang.
  const leftSince = done.filter(({ to }) => to > oldest).length
  const cameSince = waiting.length + done.filter(({ from }) => from >= oldest).length
  return {
    waiting,
    entered: stays.filter(({ from, came }) => came && from > since).length,
    left: done.filter(({ to }) => to > since).length,
    dwell: spreadOf(done.filter(({ early }) => !early).map(({ from, to }) => to - from)),
    unknownStart: done.filter(({ early }) => early).length,
    grows: cameSince > leftSince
  }
}
