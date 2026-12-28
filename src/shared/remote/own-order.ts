/**
 * Eine eigene Ordnung als Baum (remote-control/317, Konzept K2 und K5): wer unter wem steht und in welcher Folge. Es gilt,
 * was der Rechner rechnet, damit zwei Geräte zusammen keinen Kreis legen können; das Handy rechnet mit derselben Regel nur
 * voraus, was gleich dasteht (318).
 */
export interface OwnOrder {
  /** Wer unter wem steht, nach Kennung; auch Verschwundene bleiben darin, damit ihre Kinder nach oben rücken können. */
  under: Readonly<Record<string, string>>
  /** Von oben nach unten, über alle Ebenen. Wer fehlt, ist neu. */
  order: readonly string[]
}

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

/** `before` und `after`: neben `at`, auf dessen Ebene. `into`: unter `at`, zuoberst. `top`: auf die oberste Ebene, ganz oben. */
export type OwnSpot = { how: 'before' | 'after' | 'into'; at: string } | { how: 'top' }

/**
 * Die Ordnung danach; `undefined`, wenn er unter sich selbst stünde. `seen`: die Folge, die auf dem Gerät gerade zu sehen
 * ist. Was noch keinen Platz hat, bekommt daraus einen, vor allem Bekannten.
 */
export function moved(
  own: OwnOrder,
  id: string,
  spot: OwnSpot,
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
  // Verglichen wird nur unter Geschwistern: Ganz vorn heißt, zuoberst auf seiner Ebene.
  if (spot.how === 'top' || spot.how === 'into') return { under, order: [id, ...rest] }
  const beside = rest.indexOf(spot.at)
  if (beside < 0) return { under, order: [id, ...rest] }
  return { under, order: rest.toSpliced(spot.how === 'after' ? beside + 1 : beside, 0, id) }
}
