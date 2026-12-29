/**
 * Wohin eine gezogene Zeile fällt (remote-control/318, Konzept K5), rein: für flache Listen und für Bäume. Gerechnet wird
 * mit den Plätzen beim Anheben, nie mit den rutschenden Zeilen; darum springt nichts, solange der Finger ruht. Weiß nichts
 * darüber, was eine Zeile ist: Sie nennt nur Stellen.
 */

/** Eine Zeile, wie sie beim Anheben stand. */
interface RowPlace {
  top: number
  height: number
  /** 0 für die oberste Ebene, wie überall in einer flachen Liste. */
  depth: number
  /** Hat die Gezogene einen, findet sie nur neben Zeilen mit demselben Platz (327). */
  slot?: string | undefined
}

/** `before` und `after`: neben der Zeile `at`, auf ihrer Ebene. `into`: unter ihr, zuoberst. */
export interface RowSpot {
  how: 'before' | 'after' | 'into'
  at: number
}

export interface Landing {
  /** Vor der wievielten der übrigen Zeilen die Lücke offen ist; in einer flachen Liste die neue Stelle. */
  gap: number
  /** Die Ebene, auf der sie landet. */
  depth: number
  /** Unter welcher Zeile sie dann steht. */
  under?: number | undefined
  /** Ohne bleibt sie, wo sie war. */
  spot?: RowSpot
}

/** So weit darf der Finger zittern, ohne dass sich etwas bewegt oder das Warten neu beginnt. */
const STILL = 8
const CALM = 10
/** So lange muss sie über einer anderen ruhen, um sich unterzuordnen. */
export const DWELL_MS = 500
/** Dieser Teil der Zeile gilt als ihre Mitte; ist sie einmal gewählt, bleibt sie es bis fast an den Rand. */
const MIDDLE = 0.25
const KEPT = 0.12

export interface RowDrag {
  /** Wohin sie fiele, wenn ihre Oberkante gerade bei `top` liegt. `now` läuft in Millisekunden. */
  landing(top: number, now: number): Landing
  /** Wo die Zeile `at` zum Schein steht, gemessen von ihrem Platz; Mitgezogene und die Gezogene selbst haben keinen. */
  shift(at: number, landing: Landing): number
  /** Die Oberkante der Lücke; sie ist so hoch wie die gezogene Zeile. */
  gapTop(landing: Landing): number
  /** Ob sie mit der gezogenen mitgeht. */
  carried(at: number): boolean
}

/** `nests`: Zeilen lassen sich unterordnen. */
export function rowDrag(places: readonly RowPlace[], from: number, nests: boolean): RowDrag {
  const own = places[from] ?? { top: 0, height: 0, depth: 0 }
  const after = places.findIndex(({ depth }, at) => at > from && depth <= own.depth)
  const next = after < 0 ? places.length : after
  const carried = (at: number): boolean => at > from && at < next
  /** Der nächste Flachere darüber. */
  const above = (at: number): number | undefined => {
    const depth = places[at]?.depth ?? 0
    const found = places.findLastIndex((place, one) => one < at && place.depth < depth)
    return found < 0 ? undefined : found
  }
  // Ohne die Gezogenen rückt der Rest zusammen; Abstände zwischen den Zeilen zählen zur oberen.
  let end = places[0]?.top ?? 0
  const rest = places.flatMap((place, at) => {
    if (at === from || carried(at)) return []
    const height = (places[at + 1]?.top ?? place.top + place.height) - place.top
    const row = { at, depth: place.depth, top: end, height }
    end += height
    return [row]
  })
  const edges = [...rest.map(({ top }) => top), end]
  const edge = (gap: number): number => edges[gap] ?? end
  const home: Landing = { gap: from, depth: own.depth, under: above(from) }
  let moved = false
  /** Über wessen Mitte sie gerade ruht, seit wann und wo. */
  let aim: { over: number; top: number; since: number } | undefined
  let into: number | undefined

  function nest(top: number, now: number): void {
    const over = rest.findIndex((row) => top >= row.top && top < row.top + row.height)
    const row = rest[over]
    const part = row ? (top - row.top) / row.height : 0
    if (into === over && part > KEPT && part < 1 - KEPT) return
    into = undefined
    // Unter wem sie schon steht, dem ordnet sie sich nicht noch einmal unter.
    if (!row || row.at === home.under || part <= MIDDLE || part >= 1 - MIDDLE) {
      aim = undefined
      return
    }
    if (aim?.over !== over || Math.abs(top - aim.top) > CALM) aim = { over, top, since: now }
    if (now - aim.since >= DWELL_MS) into = over
  }

  /** Neben ihresgleichen: vor jeder davon, oder hinter der letzten mit allem, was unter der steht. */
  const stops = rest.flatMap(({ at }, gap): { gap: number; spot: RowSpot }[] =>
    own.slot !== undefined && places[at]?.slot === own.slot ? [{ gap, spot: { how: 'before', at } }] : []
  )
  const last = stops.at(-1)
  if (last) {
    const depth = rest[last.gap]?.depth ?? 0
    const below = rest.findIndex((row, gap) => gap > last.gap && row.depth <= depth)
    stops.push({ gap: below < 0 ? rest.length : below, spot: { how: 'after', at: last.spot.at } })
  }
  function amongOwn(top: number): Landing {
    const away = ({ gap }: { gap: number }): number => Math.abs(edge(gap) - top)
    const best = stops.toSorted((a, b) => away(a) - away(b))[0]
    return !best || best.gap === home.gap ? home : { ...home, ...best }
  }

  function between(top: number): Landing {
    if (own.slot !== undefined) return amongOwn(top)
    const gap = edges.reduce((best, one, at) => (Math.abs(one - top) < Math.abs(edge(best) - top) ? at : best), 0)
    // Am alten Platz bleibt sie auf ihrer Ebene; erst deutlich darunter rückt sie heraus.
    if (gap === home.gap && top < edge(gap) + 2 * CALM) return home
    const prev = rest[gap - 1]
    const below = rest[gap]
    const beside = (how: 'before' | 'after', { at, depth }: { at: number; depth: number }): Landing => {
      const under = above(at)
      return gap === home.gap && under === home.under ? home : { gap, depth, under, spot: { how, at } }
    }
    // Zwischen zwei Ebenen entscheidet, von welcher Seite sie kommt.
    if (prev && prev.depth > (below?.depth ?? 0) && top < edge(gap)) return beside('after', prev)
    if (below) return beside('before', below)
    const last = rest.findLast(({ depth }) => depth === 0)
    return last ? beside('after', last) : home
  }

  return {
    landing(top, now) {
      moved ||= Math.abs(top - own.top) > STILL
      if (!moved) return home
      if (nests) nest(top, now)
      const target = into === undefined ? undefined : rest[into]
      if (into === undefined || !target) return between(top)
      return { gap: into + 1, depth: target.depth + 1, under: target.at, spot: { how: 'into', at: target.at } }
    },
    shift(at, { gap }) {
      const index = rest.findIndex((row) => row.at === at)
      const row = rest[index]
      if (!row) return 0
      return row.top - (places[at]?.top ?? 0) + (index >= gap ? own.height : 0)
    },
    gapTop: ({ gap }) => edge(gap),
    carried
  }
}
