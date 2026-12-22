import { computed, ref } from 'vue'
import { dropMove, tabSlotAt } from '../frame/tab-order'

/** Der eigene Typ hält Felder, Terminal und Explorer heraus, und die Leiste nimmt nichts Fremdes an. */
const TAB_TYPE = 'application/x-minimap-tab'

interface TabOrder {
  /** Die Tabs in der Folge der Leiste. */
  ids: () => readonly number[]
  /** Die Elemente der Tabs in derselben Folge. */
  elements: () => readonly HTMLElement[]
  move: (tab: number, to: number) => void
}

/**
 * Ziehen ordnet die Tabs um (app-rahmen/99, Plan Entscheidung 12, wie `use-ribbon-drag.ts`): Ein Strich zeigt die
 * Lücke unter dem Zeiger, das Loslassen setzt den Tab dorthin. Wo sich nichts änderte, steht kein Strich. Verschieben
 * ist kein Schritt im Verlauf und wechselt keine Ansicht.
 */
export function useTabDrag(order: TabOrder) {
  const dragged = ref<number>()
  const slot = ref<number>()

  /** Die Lücke für den Strich; keine, wo das Loslassen nichts änderte. */
  const dropSlot = computed(() => {
    if (dragged.value === undefined || slot.value === undefined) return undefined
    return dropMove(order.ids().indexOf(dragged.value), slot.value) === undefined ? undefined : slot.value
  })

  /** Der Strich am Tab `index`: vor ihm, oder hinter dem letzten. */
  function lineAt(index: number): 'drop-before' | 'drop-after' | undefined {
    if (dropSlot.value === index) return 'drop-before'
    return dropSlot.value === index + 1 && index === order.ids().length - 1 ? 'drop-after' : undefined
  }

  function start(tab: number, event: DragEvent): void {
    if (!event.dataTransfer) return
    dragged.value = tab
    event.dataTransfer.setData(TAB_TYPE, String(tab))
    event.dataTransfer.effectAllowed = 'move'
  }

  function end(): void {
    dragged.value = undefined
    slot.value = undefined
  }

  const ours = (event: DragEvent): boolean =>
    dragged.value !== undefined && !!event.dataTransfer?.types.includes(TAB_TYPE)

  function over(event: DragEvent): void {
    if (!ours(event)) return
    event.preventDefault()
    event.dataTransfer!.dropEffect = 'move'
    slot.value = tabSlotAt(
      event.clientX,
      order.elements().map((element) => element.getBoundingClientRect())
    )
  }

  /** Nur das Verlassen der ganzen Reihe zählt, nicht der Wechsel zwischen ihren Tabs. */
  function leave(event: DragEvent): void {
    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) slot.value = undefined
  }

  function drop(event: DragEvent): void {
    const tab = dragged.value
    const target = dropSlot.value
    const taken = ours(event)
    end()
    if (!taken || tab === undefined) return
    event.preventDefault()
    const to = target === undefined ? undefined : dropMove(order.ids().indexOf(tab), target)
    if (to !== undefined) order.move(tab, to)
  }

  return { lineAt, start, end, over, leave, drop }
}
