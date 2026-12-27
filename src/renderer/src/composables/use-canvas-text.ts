import { watch } from 'vue'
import { setNodeFields } from '../../../shared/canvas/edit'
import { nodeText } from '../canvas/interaction'
import type { createCanvasDocument } from './use-canvas-document'
import { createTextEdit, type TextEdit } from './use-text-edit'

type CanvasDocument = ReturnType<typeof createCanvasDocument>
type TextDocument = Pick<CanvasDocument, 'doc' | 'apply' | 'hold' | 'canEdit'> &
  Partial<Pick<CanvasDocument, 'textDrafts'>>

/**
 * Das offene Textfeld einer Canvas (infrastructure/27): Es liest den Text der Knoten aus dem Dokument
 * und schreibt ihn als Schritt mit seiner Gruppe fürs Rückgängigmachen zurück. Ruhte die Datei,
 * kommt vorgemerkter Text ins Dokument, sobald sie sich wieder ändern lässt.
 */
export function useCanvasText(canvas: TextDocument, setTimer: (fn: () => void, ms: number) => () => void): TextEdit {
  const edit = createTextEdit(
    {
      textOf: (id) => nodeText(canvas.doc.value, id),
      commit: (id, text, undoGroup) => canvas.apply((d) => setNodeFields(d, [id], { text }), { undoGroup }),
      hold: (id) => canvas.hold(id),
      canEdit: () => canvas.canEdit.value,
      setTimer
    },
    canvas.textDrafts
  )
  // Der passende Stand kann schon beim Aufbau da sein oder erst nach einer weiteren Änderung von außen.
  const waitingFor = () => (canvas.textDrafts?.pending.value.length ? canvas.doc.value : undefined)
  watch(
    [canvas.canEdit, waitingFor],
    ([can, doc], [wasEditable]) => {
      if (can && (!wasEditable || doc)) edit.resume(wasEditable ? 'pending' : 'all')
    },
    { immediate: true }
  )
  return edit
}
