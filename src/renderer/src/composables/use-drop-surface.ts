import { ref, watch } from 'vue'

/**
 * Eine Fläche, auf die man Dateien zieht (Terminal einer Session, Shell): `over` hebt sie
 * hervor, solange etwas darüber schwebt, das sie annimmt (`takes`). Erst das Abfangen in
 * `dragOver` erlaubt das Loslassen; `dropped` bekommt, was losgelassen wurde. Endet ein Zug
 * woanders (`dragging` fällt zurück), geht die Hervorhebung mit.
 */
export function useDropSurface(
  takes: (event: DragEvent) => boolean,
  dropped: (transfer: DataTransfer | null) => void,
  dragging: () => unknown
) {
  const over = ref(false)

  function dragOver(event: DragEvent): void {
    if (!takes(event)) return
    event.preventDefault()
    event.dataTransfer!.dropEffect = 'copy'
    over.value = true
  }

  /** Ein Wechsel auf ein Kind der Fläche ist kein Verlassen. */
  function dragLeave(event: DragEvent): void {
    const surface = event.currentTarget
    if (surface instanceof HTMLElement && event.relatedTarget instanceof Node && surface.contains(event.relatedTarget))
      return
    over.value = false
  }

  function drop(event: DragEvent): void {
    over.value = false
    if (!takes(event)) return
    event.preventDefault()
    dropped(event.dataTransfer)
  }

  watch(dragging, (now) => {
    if (!now) over.value = false
  })

  return { over, dragOver, dragLeave, drop }
}
