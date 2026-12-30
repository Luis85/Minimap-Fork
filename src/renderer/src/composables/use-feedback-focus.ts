/** Hält die Tastatur im Feedback-Dialog, wenn ein Versand die Auswahl im offenen Fenster verändert. */
import { computed, nextTick, watch } from 'vue'
import { useFeedbackStore } from '../stores/feedback'

interface FocusTargets {
  dialog: () => HTMLDialogElement | null | undefined
  reserved: () => boolean
  focusContent: () => void
}

function focusedControl(dialog?: HTMLDialogElement | null) {
  const active = document.activeElement
  return active === document.body || active === dialog ? undefined : active
}

export function useFeedbackFocus({ dialog, reserved, focusContent }: FocusTargets) {
  const feedback = useFeedbackStore()
  const visiblePost = computed(() => {
    const state = feedback.state
    return feedback.preview?.post ?? (state && state.kind !== 'draft' ? state.post : undefined)
  })
  // Nach einer Ablehnung ist der Editor erst nach dem Nachlesen wieder bedienbar.
  const waiting = computed(() => feedback.activity === 'publishing' || (!visiblePost.value && feedback.locked))

  async function focusText(keepFocus = false) {
    await nextTick()
    if (keepFocus && focusedControl(dialog())) return
    if (!reserved()) focusContent()
  }

  // Ein Versand kann den aktiven Knopf entfernen oder die Eingabe vorübergehend sperren.
  // Bleibt der Editor stehen, kehrt die Tastatur genau in das vorherige Feld zurück.
  let pending: Element | undefined
  watch([visiblePost, () => feedback.issue, () => feedback.sending, () => feedback.verifying, waiting], async () => {
    const root = dialog()
    const active = focusedControl(root)
    const before = active ?? pending
    pending = undefined
    if (reserved() || !root || !before || (active && !root.contains(active))) return
    if (waiting.value) {
      pending = before
      return
    }
    const disabled = before.matches(':disabled')
    await nextTick()
    if (!root.isConnected || reserved() || focusedControl(root)) return
    if (!before.isConnected) focusContent()
    else if (disabled && before instanceof HTMLElement) before.focus()
  })

  return { visiblePost, focusText }
}
