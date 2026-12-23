/** Zeichnen auf dem Whiteboard: die Zeichnung einer Seite ändern und zurücknehmen (app-whiteboards/02). */
import { computed, shallowRef, watch } from 'vue'
import { emptyBoard, type Board } from '../../../shared/whiteboard/board'
import { useWhiteboardStore } from '../stores/whiteboard'

/**
 * Die Zeichnung der gezeigten Seite und ihr „Rückgängig“ (app-whiteboards/02). Wechselt die Seite, wechselt die
 * Zeichnung mit, und „Rückgängig“ beginnt neu.
 */
export function useWhiteboardDrawing(page: () => string) {
  const store = useWhiteboardStore()
  const board = computed(() => store.boardOf(page()) ?? emptyBoard)
  const history = shallowRef<readonly Board[]>([])

  function change(next: Board): void {
    history.value = [...history.value, board.value]
    store.draw(page(), next)
  }

  function undo(): void {
    const before = history.value.at(-1)
    if (!before) return
    history.value = history.value.slice(0, -1)
    store.draw(page(), before)
  }

  watch(page, () => (history.value = []), { flush: 'sync' })
  return { board, change, undo, undoable: computed(() => history.value.length > 0) }
}
