import { computed } from 'vue'
import { noticeActions, noticeView, type NoticeAction } from '../canvas/notice'
import type { createCanvasDocument } from './use-canvas-document'
import { useMessages } from './use-i18n'
import { canRecover } from '../canvas/recovery'

/** Der Hinweis über einer Canvas und was jeder seiner Knöpfe tut; `close` schließt das Feld. */
export function useCanvasNotice(canvas: ReturnType<typeof createCanvasDocument>, close: () => void) {
  const t = useMessages()
  const notice = computed(() =>
    noticeView(canvas.notice.value, { ...t.value.canvas.edit, newerFormat: t.value.whiteboardInk.newerFormat })
  )

  /** Was jeder Knopf im Hinweis tut; welche es gibt, bestimmt `noticeActions`. */
  const noticeButtons = computed(() => {
    const texts = t.value.canvas.edit
    const seen = canvas.recovery.value
    const doc = canvas.doc.value
    const buttons: Record<NoticeAction, { label: string; run: () => void; disabled?: boolean }> = {
      undoOverwritten: {
        label: texts.undoOverwritten,
        disabled: !canvas.canEdit.value || !doc || !seen || !canRecover(doc, seen),
        run: () => {
          if (seen === canvas.notice.value) canvas.restoreOverwritten()
        }
      },
      dismiss: {
        label: texts.dismiss,
        run: () => {
          if (seen === canvas.notice.value) canvas.recovery.value = undefined
        }
      },
      restore: { label: texts.restore, run: () => void canvas.restore() },
      close: { label: texts.close, run: close },
      retry: { label: texts.retry, run: () => void canvas.flush() }
    }
    return noticeActions(notice.value?.kind).map((action) => buttons[action])
  })

  return { notice, noticeButtons }
}
