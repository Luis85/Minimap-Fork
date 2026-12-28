/** Was nach dem Umstellen im Backlog steht (remote-control/318): Sortierung, Aufgeklapptes, die Meldung und der Weg zurück. */
import { shallowRef, type ComputedRef, type WritableComputedRef } from 'vue'
import type { RemoteArrangement, RemotePull } from '../../../../shared/remote/pulls'
import type { PullFilter } from '../pulls/pull-list'
import { toggled, treeRows, type TreeSpot } from '../tree-list'
import { usePhone } from './use-phone'
import { useRemoteText } from './use-remote-text'

interface Said {
  text: string
  /** Womit der Schritt sich zurücknehmen lässt; ohne geht es nicht (mehr). */
  back?: { pull: string; filter: PullFilter }
}
/** Mehr nimmt der Rechner auf einmal nicht an. */
const MOST_SEEN = 500

export function usePullMoves(all: ComputedRef<RemotePull[]>, filter: WritableComputedRef<PullFilter>) {
  const { backlog } = usePhone()
  const t = useRemoteText()
  const said = shallowRef<Said>()
  const titleOf = (id: string | undefined) => all.value.find((pull) => pull.id === id)?.title

  /** Steht nach einer Ablehnung oder „Rückgängig“ wieder da wie zuvor; was sonst gewählt ist, bleibt. */
  const restore = ({ sort, folds }: PullFilter): void => void (filter.value = { ...filter.value, sort, folds })

  async function move(pull: string, spot: TreeSpot): Promise<void> {
    const item = all.value.find(({ id }) => id === pull)
    if (!item) return
    const before = filter.value
    // Wer etwas neben etwas stellt, legt eine Reihenfolge fest: Die ist dann auch zu sehen.
    const sort = spot.how === 'before' || spot.how === 'after' ? 'own' : before.sort
    const seen = sort === 'own' ? treeRows(all.value, before.sort, { shut: [] }).map(({ item: { id } }) => id) : []
    const above = spot.how === 'into' ? spot.at : spot.how === 'top' ? undefined : aboveOf(spot.at)
    const folds =
      spot.how === 'into' && before.folds.shut.includes(spot.at) ? toggled(before.folds, spot.at) : before.folds
    if (sort !== before.sort || folds !== before.folds) filter.value = { ...before, sort, folds }
    const words = t.value.pulls.order
    const text =
      above === aboveOf(pull) ? words.moved : above === undefined ? words.freed : words.nested(titleOf(above) ?? '')
    await run({ pull, spot, seen: seen.slice(0, MOST_SEEN) }, { text, back: { pull, filter: before } }, before)
  }
  /** Unter wem er in der Liste steht. */
  function aboveOf(id: string): string | undefined {
    const under = all.value.find((pull) => pull.id === id)?.under
    return titleOf(under) === undefined ? undefined : under
  }
  async function run(order: RemoteArrangement, step: Said, before?: PullFilter): Promise<void> {
    said.value = step
    const refused = await backlog.arrange(order)
    if (!refused || said.value !== step) return
    said.value = { text: t.value.pulls.order.refused[refused] }
    if (before) restore(before)
  }
  async function undo(): Promise<void> {
    const back = said.value?.back
    if (!back) return
    restore(back.filter)
    await run({ pull: back.pull, spot: { how: 'back' }, seen: [] }, { text: t.value.pulls.order.undone })
  }
  /** Eine Meldung ohne Schritt davor. */
  const tell = (text: string): void => void (said.value = { text })
  return { move, undo, said, tell, close: () => (said.value = undefined) }
}
