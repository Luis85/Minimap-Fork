/**
 * Der eigene Baum der Pull Requests (remote-control/317, Konzept K2 und K5): wer unter wem steht und in welcher Folge.
 * Gerechnet wird am Rechner, damit zwei Geräte zusammen keinen Kreis legen können.
 */
import type { OwnOrder } from '../ports/pull-order'

/** Ob `id` gleich `top` ist oder irgendwo darunter steht. */
function isWithin(under: OwnOrder['under'], id: string, top: string): boolean {
  const seen = new Set<string>()
  for (let at: string | undefined = id; at !== undefined && !seen.has(at); at = under[at]) {
    if (at === top) return true
    seen.add(at)
  }
  return false
}

/**
 * Unter wem er gerade steht: der nächste über ihm, der noch offen ist. So rücken die Kinder eines gemergten eine Ebene
 * nach oben. Ein Kreis in einer beschädigten Datei gilt nicht.
 */
export function openAbove({ under }: OwnOrder, id: string, isOpen: (id: string) => boolean): string | undefined {
  const seen = new Set([id])
  let above = under[id]
  while (above !== undefined && !seen.has(above) && !isOpen(above)) {
    seen.add(above)
    above = under[above]
  }
  if (above === undefined || seen.has(above)) return undefined
  return isWithin(under, above, id) ? undefined : above
}

/** `before` und `after`: neben `at`, auf dessen Ebene. `into`: unter `at`. Ohne `at`: auf die oberste Ebene, ganz oben. */
type PullSpot = { how: 'before' | 'after' | 'into'; at: string } | { how: 'top' }

/**
 * Die Ordnung danach; `undefined`, wenn er unter sich selbst stünde. `seen`: die Folge, die auf dem Gerät gerade zu sehen
 * ist. Was noch keinen Platz hat, bekommt daraus einen, vor allem Bekannten.
 */
export function moved(
  own: OwnOrder,
  id: string,
  spot: PullSpot,
  { seen, isOpen }: { seen: readonly string[]; isOpen: (id: string) => boolean }
): OwnOrder | undefined {
  const at = spot.how === 'top' ? undefined : spot.at
  if (at !== undefined && isWithin(own.under, at, id)) return undefined
  const above = spot.how === 'into' ? at : at === undefined ? undefined : openAbove(own, at, isOpen)
  const { [id]: _before, ...others } = own.under
  const under = above === undefined ? others : { ...others, [id]: above }
  const ranked = new Set(own.order)
  const order = [...new Set(seen)].filter((one) => !ranked.has(one)).concat(own.order)
  // Unterordnen allein legt keine Reihenfolge fest: Ohne eigene bleibt es bei der nach Aktivität.
  if (!order.length) return { under, order }
  const rest = order.filter((one) => one !== id)
  if (spot.how === 'top') return { under, order: [id, ...rest] }
  if (spot.how === 'into') return { under, order: [...rest, id] }
  const beside = rest.indexOf(spot.at)
  if (beside < 0) return { under, order: [id, ...rest] }
  return { under, order: rest.toSpliced(spot.how === 'after' ? beside + 1 : beside, 0, id) }
}
