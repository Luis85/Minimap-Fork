import type { ShallowRef } from 'vue'
import type { CanvasFilePreview } from '../../../shared/contract/canvas'
import type { WhiteboardScope } from '../../../shared/contract/whiteboard-library'
import { api } from '../app/api'
import { unsavedOf } from '../frame/leave-answers'
import { slotOwners } from '../frame/pane-slots'
import { useEditingStore } from '../stores/editing'
import { useLeaveGuardsStore } from '../stores/leave-guards'
import type { createCanvasDocument } from './use-canvas-document'
import type { useCanvasLeave } from './use-canvas-leave'
import { useDomEvent } from './use-dom-event'

/** Wer das Board des Fensters zuletzt zeigte: Nur der beendet beim Gehen den Wächter, nie den einer neuen Ansicht. */
const editor = slotOwners()
const EDITOR = 'whiteboard'

interface WhiteboardSync {
  scope: WhiteboardScope
  path: string
  canvas: Pick<ReturnType<typeof createCanvasDocument>, 'receive'>
  /** Die Dateiknoten des Boards (whiteboard-canvas/04), wie in `use-canvas-sync.ts`. */
  files: ShallowRef<Record<string, CanvasFilePreview>>
  /** Meldet dem Hauptprozess die Dateien im Ausschnitt; `true` sofort. */
  sendWatched: (now: boolean) => void
  leave: Omit<ReturnType<typeof useCanvasLeave>, 'takeDiscard'>
}

/**
 * Die Verbindung eines Boards aus der Whiteboard-Bibliothek zum Hauptprozess (whiteboard-canvas/01),
 * wie `use-canvas-sync.ts` für ein Feld: `start` lässt das Board unter der Wurzel seines Bereichs
 * beobachten und fragt vor dem Verlassen der Seite, dem Schließen des Fensters und dem Beenden. `stop` meldet alles ab und schließt die Canvas.
 * Beim Abschalten der Erweiterung wartet die gewählte Wirkung auf die übrigen Fenster.
 * Die Seite hat kein Feld und keinen Slot; die Dateiknoten im Ausschnitt beobachtet der Wächter des Boards
 * (whiteboard-canvas/04).
 */
export function useWhiteboardSync({ scope, path, canvas, files, sendWatched, leave }: WhiteboardSync) {
  const guards = useLeaveGuardsStore()
  const editing = useEditingStore()
  const unsubscribe: (() => void)[] = []
  useDomEvent('window', 'beforeunload', leave.onUnload)

  function start(): void {
    // Eine parallele Vorschau darf zum eigenen vorgemerkten Text zurückkehren. Am Fenster gilt das ganze Dokument.
    const inBoard = () => leave.hasUnsaved(false, 'view')
    unsubscribe.push(
      guards.guardPage(
        (_next, keeps) => {
          if (!inBoard()) return
          // Nach dem Schreiben oder Verwerfen meldet die Canvas nur noch neue Eingaben als ungespeichert.
          keeps(false)
          return leave.confirmLeave()
        },
        inBoard,
        leave.prepareLeave
      ),
      // Auch Fenster schließen und App beenden fragen das Board.
      editing.addLeaveCheck(
        (_revoke, asking) => leave.confirmLeave({ asking, window: true }),
        leave.hasUnsaved,
        () => unsavedOf(leave, leave.hasUnsaved, true)
      ),
      api.whiteboardLibrary.onUpdate((update) => {
        if (update.scope !== scope || update.path !== path) return
        canvas.receive(update.state)
      }),
      api.whiteboardLibrary.onFiles((update) => {
        if (update.scope !== scope || update.path !== path) return
        files.value = { ...files.value, ...update.files }
      })
    )
    editor.claim(EDITOR, leave)
    api.whiteboardLibrary.show({ scope, path })
    sendWatched(true)
  }

  function stop(): void {
    for (const off of unsubscribe.splice(0)) off()
    if (editor.release(EDITOR, leave)) api.whiteboardLibrary.show({ scope })
    leave.close()
  }

  return { start, stop }
}
