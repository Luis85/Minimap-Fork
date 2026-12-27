/**
 * Die Zeile, die oben im Blick steht (remote-control/218): Kommt darüber etwas dazu oder ändert dort etwas seine Höhe,
 * sagt sie, um wie viel sie sich verschob. Gemerkt wird sie samt dem, worin sie steht: Zeichnet die Seite die Zeile
 * selbst neu, gilt das nächste, das blieb.
 */
interface Held {
  item: Element
  /** Abstand zum oberen Rand des Rollenden. */
  top: number
}

/** Darin stehen Zeilen nicht mehr untereinander. */
const WHOLE = 'p, pre, li, summary, table, button'

/** Der erste, der unter den oberen Rand reicht; die Kinder stehen untereinander, darum genügen wenige Blicke. */
function firstBelow(items: HTMLCollection, edge: number): Element | undefined {
  let from = 0
  let to = items.length
  while (from < to) {
    const middle = (from + to) >> 1
    if ((items[middle]?.getBoundingClientRect().bottom ?? 0) > edge) to = middle
    else from = middle + 1
  }
  return items[from]
}

export function heldLine() {
  let held: Held[] = []
  return {
    /** Merkt sich die oberste sichtbare Zeile in `box`. */
    note(box: Element): void {
      const edge = box.getBoundingClientRect().top
      held = []
      for (let at = firstBelow(box.children, edge); at; at = firstBelow(at.children, edge)) {
        held.unshift({ item: at, top: at.getBoundingClientRect().top - edge })
        if (at.matches(WHOLE)) break
      }
    },
    /** Um so viel steht sie jetzt tiefer. */
    shift(box: Element): number {
      const line = held.find(({ item }) => item.isConnected)
      return line ? line.item.getBoundingClientRect().top - box.getBoundingClientRect().top - line.top : 0
    }
  }
}
