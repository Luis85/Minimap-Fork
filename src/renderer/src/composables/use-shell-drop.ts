import { ref, watch, type Ref } from 'vue'
import { api } from '../app/api'
import { droppedEntry, shellTakesDrop } from '../explorer/file-drag'
import { useDragStore } from '../stores/drag'
import { useEnvironmentStore } from '../stores/environment'
import { useShellsStore } from '../stores/shells'
import { shellDropText } from '../terminal/shell-drop'

export interface ShellDropSetup {
  shellId: () => string
  /** Die Stelle, an der das Terminal hängt. */
  target: () => HTMLElement | undefined
  /** Fügt den Text ein wie aus der Zwischenablage. */
  paste: (text: string) => void
}

/**
 * Dateien und Ordner auf das Terminal einer Shell ziehen (terminal/61): Es fügt
 * die absoluten Pfade in der Schreibweise der Shell ein, ohne abzuschicken. Die
 * Stelle, an der das Terminal hängt, nimmt das Ziehen an, im Feld wie in der
 * Kachel: Dort ist das Terminal selbst `inert` und lässt die Maus durch. Das
 * Ergebnis sagt, ob gerade etwas Passendes darüber schwebt.
 */
export function useShellDrop({ shellId, target, paste }: ShellDropSetup): Ref<boolean> {
  const shells = useShellsStore()
  const drag = useDragStore()
  const environment = useEnvironmentStore()
  /** Etwas, das die Shell annimmt, schwebt über ihrem Terminal. */
  const dragOverShell = ref(false)

  /**
   * Nur eine offene Shell mit Antwort auf `shell.open` nimmt etwas an: Ihr Name
   * bestimmt die Schreibweise der Pfade (terminal/61).
   */
  function takes(event: DragEvent): boolean {
    const entry = shells.byId(shellId())
    return shellTakesDrop({ open: entry?.state === 'open' && entry.shell !== undefined }, event.dataTransfer)
  }

  /** Erst das Abfangen erlaubt das Loslassen. */
  function dragOver(event: DragEvent): void {
    if (!takes(event)) return
    event.preventDefault()
    event.dataTransfer!.dropEffect = 'copy'
    dragOverShell.value = true
  }

  function dragLeave(event: DragEvent): void {
    const surface = event.currentTarget
    if (surface instanceof HTMLElement && event.relatedTarget instanceof Node && surface.contains(event.relatedTarget))
      return
    dragOverShell.value = false
  }

  /** Bracketed Paste, wenn die Shell es will; danach hat das Terminal im aktiven Feld die Tastatur. */
  function drop(event: DragEvent): void {
    dragOverShell.value = false
    if (!takes(event)) return
    event.preventDefault()
    const transfer = event.dataTransfer
    const text = shellDropText(
      { shell: shells.byId(shellId())?.shell, system: api.host.id, root: environment.environment?.path },
      droppedEntry(transfer),
      () => [...(transfer?.files ?? [])].map((file) => api.pathOfFile(file))
    )
    if (text) paste(text)
  }

  watch(
    target,
    (element, _old, onCleanup) => {
      if (!element) return
      element.addEventListener('dragover', dragOver)
      element.addEventListener('dragleave', dragLeave)
      element.addEventListener('drop', drop)
      onCleanup(() => {
        element.removeEventListener('dragover', dragOver)
        element.removeEventListener('dragleave', dragLeave)
        element.removeEventListener('drop', drop)
        dragOverShell.value = false
      })
    },
    { immediate: true }
  )

  // Ein Zug aus dem Baum, der woanders endet, nimmt die Hervorhebung mit.
  watch(
    () => drag.dragging,
    (dragging) => {
      if (!dragging) dragOverShell.value = false
    }
  )

  return dragOverShell
}
