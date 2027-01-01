/** Was nach dem Umstellen im Backlog steht (remote-control/318): Sortierung, Aufgeklapptes, die Meldung und der Weg zurück. */
import type { ComputedRef, WritableComputedRef } from 'vue'
import type { RemoteArrangement, RemotePull } from '../../../../shared/remote/pulls'
import type { PullFilter } from '../pulls/pull-list'
import { toggled, treeRows, type TreeSpot } from '../tree-list'
import type { MoveNote } from './use-move-note'
import { usePhone } from './use-phone'
import { useRemoteText } from './use-remote-text'

/** Mehr nimmt der Rechner auf einmal nicht an. */
const MOST_SEEN = 500

export function usePullMoves(
  all: ComputedRef<RemotePull[]>,
  filter: WritableComputedRef<PullFilter>,
  { run }: Pick<MoveNote, 'run'>
) {
  const { backlog } = usePhone()
  const t = useRemoteText()
  const titleOf = (id: string | undefined) => all.value.find((pull) => pull.id === id)?.title

  /** Steht nach einer Ablehnung oder „Rückgängig“ wieder da wie zuvor; was sonst gewählt ist, bleibt. */
  const restore = ({ sort, folds }: PullFilter): void => void (filter.value = { ...filter.value, sort, folds })

  async function move(pull: string, spot: TreeSpot): Promise<void> {
    const item = all.value.find(({ id }) => id === pull)
    if (!item) return
    const before = filter.value
    const { sort, folds } = shownAfter(before, spot)
    const seen = sort === 'own' ? treeRows(all.value, before.sort, { shut: [] }).map(({ item: { id } }) => id) : []
    if (sort !== before.sort || folds !== before.folds) filter.value = { ...before, sort, folds }
    const text = wordsFor(pull, spot)
    const arranged = { pull, spot, seen: seen.slice(0, MOST_SEEN) }
    const refused = await run({ text, back: () => undo(pull, before) }, () => arrange(arranged))
    if (refused) restore(before)
  }
  /** Sortierung und Aufgeklapptes, mit denen die neue Stelle zu sehen ist. */
  function shownAfter({ sort, folds }: PullFilter, spot: TreeSpot): Pick<PullFilter, 'sort' | 'folds'> {
    // Wer etwas neben etwas stellt, legt eine Reihenfolge fest: Die ist dann auch zu sehen.
    if (spot.how === 'before' || spot.how === 'after') return { sort: 'own', folds }
    const opens = spot.how === 'into' && folds.shut.includes(spot.at)
    return { sort, folds: opens ? toggled(folds, spot.at) : folds }
  }
  /** Die Meldung: nur verschoben, von etwas gelöst oder unter etwas gestellt. */
  function wordsFor(pull: string, spot: TreeSpot): string {
    const words = t.value.pulls.order
    const above = spot.how === 'into' ? spot.at : spot.how === 'top' ? undefined : aboveOf(spot.at)
    if (above === aboveOf(pull)) return words.moved
    return above === undefined ? words.freed : words.nested(titleOf(above) ?? '')
  }
  /** Unter wem er in der Liste steht. */
  function aboveOf(id: string): string | undefined {
    const under = all.value.find((pull) => pull.id === id)?.under
    return titleOf(under) === undefined ? undefined : under
  }
  /** Warum der Rechner es nicht tat, in Worten. */
  async function arrange(order: RemoteArrangement): Promise<string | undefined> {
    const refused = await backlog.arrange(order)
    return refused && t.value.pulls.order.refused[refused]
  }
  async function undo(pull: string, before: PullFilter): Promise<void> {
    restore(before)
    await run({ text: t.value.pulls.order.undone }, () => arrange({ pull, spot: { how: 'back' }, seen: [] }))
  }
  return { move }
}
