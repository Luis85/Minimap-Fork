/**
 * Pull Requests umstellen (remote-control/318): Die neue Ordnung steht sofort da, der Rechner bekommt die Schritte der
 * Reihe nach. Lehnt er einen ab, steht wieder da, was er kennt.
 */
import { shallowRef } from 'vue'
import type { RemoteArrangement, RemotePull } from '../../../../shared/remote/pulls'
import { arrangePull, type NotArranged } from '../api/pulls'
import type { Send } from '../api/sessions'
import { placed, placesAfter, placesOf, type PullPlace } from '../pulls/pull-order'

type Rows = (rows: RemotePull[]) => RemotePull[]

export function usePullOrder(
  send: Send,
  /** Die Zeilen, wie der Rechner sie zuletzt schickte. */
  read: () => RemotePull[] | undefined,
  /** Wartet auf eine Liste, die schon unterwegs ist: Sie kennt den Schritt vielleicht noch nicht. */
  settle: () => Promise<void> | undefined,
  /** Alles ist beantwortet: Was gespeichert ist, bleibt stehen, bis die nächste Liste kommt. */
  keep: (arranged: Rows | undefined) => void
) {
  /** Die Plätze, solange der Rechner sie noch nicht bestätigt hat. */
  const ahead = shallowRef<ReadonlyMap<string, PullPlace>>()
  /** Die Plätze vor dem letzten Schritt. */
  let before: ReadonlyMap<string, PullPlace> | undefined
  let last: Promise<unknown> = Promise.resolve()
  let steps = 0

  const withPlaces = (rows: RemotePull[], places = ahead.value): RemotePull[] =>
    rows.map((row) => {
      const at = places?.get(row.id)
      return at ? placed(row, at) : row
    })

  async function arrange(order: RemoteArrangement): Promise<NotArranged | undefined> {
    const now = withPlaces(read() ?? [])
    ahead.value = order.spot.how === 'back' ? (before ?? placesOf(now)) : placesAfter(now, order)
    before = placesOf(now)
    const step = ++steps
    const sent = last.then(() => arrangePull(send, order))
    last = sent
    const refused = await sent
    await settle()
    // Kam inzwischen ein weiterer Schritt, räumt er auf.
    if (step !== steps) return refused
    const places = ahead.value
    ahead.value = undefined
    keep(refused ? undefined : (rows) => withPlaces(rows, places))
    return refused
  }
  function forget(): void {
    steps += 1
    ahead.value = undefined
    before = undefined
  }
  return { withPlaces, arrange, forget }
}
