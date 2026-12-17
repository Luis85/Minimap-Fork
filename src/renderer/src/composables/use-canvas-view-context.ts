import { computed, provide, watch } from 'vue'
import { resizeNode, setNodeFields } from '../../../shared/canvas/edit'
import type { CanvasTheme } from '../canvas/colors'
import { nodeText } from '../canvas/interaction'
import { openBanner as bannerOfOpen } from '../canvas/notice'
import { canvasContextKey, type CanvasContext } from './use-canvas-context'
import type { createCanvasDocument } from './use-canvas-document'
import { useExternalOpen } from './use-external-open'
import { useMessages } from './use-i18n'
import { createTextEdit } from './use-text-edit'

type Lookup = Pick<CanvasContext, 'html' | 'file' | 'resolved' | 'image'>

interface ViewContextDeps {
  canvas: ReturnType<typeof createCanvasDocument>
  theme: CanvasTheme
  uid: string
  lookup: Lookup
  beginInteraction: (id: string) => void
  endInteraction: () => void
}

const setTimer = (fn: () => void, ms: number) => {
  const id = setTimeout(fn, ms)
  return () => clearTimeout(id)
}

/**
 * Was die Knoten einer Canvas-Ansicht aus ihr beziehen (`CanvasContext`): das Textfeld, Vorschauen,
 * Öffnen von Dateien und das Ende einer Größenänderung. Dazu der Hinweis, solange eine Datei im
 * Standardprogramm aufgeht. Aus `CanvasView.vue` gezogen, damit die Ansicht nur verdrahtet.
 */
export function useCanvasViewContext({
  canvas,
  theme,
  uid,
  lookup,
  beginInteraction,
  endInteraction
}: ViewContextDeps) {
  const t = useMessages()
  const edit = createTextEdit({
    textOf: (id) => nodeText(canvas.doc.value, id),
    commit: (id, text, undoGroup) => canvas.apply((d) => setNodeFields(d, [id], { text }), { undoGroup }),
    hold: (id) => canvas.hold(id),
    canEdit: () => canvas.canEdit.value,
    setTimer
  })
  // Ruhte die Datei, kommt vorgemerkter Text jetzt ins Dokument.
  watch(canvas.canEdit, (can) => can && edit.resume())

  const externalOpen = useExternalOpen()
  /** Hinweis über der Fläche, solange eine Datei im Standardprogramm aufgeht oder wenn es nicht ging. */
  const openBanner = computed(() =>
    bannerOfOpen(externalOpen.opening.value, externalOpen.failure.value, t.value.files.preview)
  )

  provide(canvasContextKey, {
    theme,
    uid,
    ...lookup,
    openFile: (path) => void externalOpen.open(path),
    editable: () => canvas.canEdit.value,
    edit,
    resizeStart: beginInteraction,
    resizeEnd: (id, box) => {
      canvas.apply((d) => resizeNode(d, id, box))
      endInteraction()
    }
  } satisfies CanvasContext)

  return { edit, openBanner }
}
