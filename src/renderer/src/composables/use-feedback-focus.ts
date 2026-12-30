/** Hält die Tastatur im Feedback-Dialog, wenn ein Versand die Auswahl im offenen Fenster verändert. */
import { computed, nextTick, watch } from 'vue'
import { useFeedbackStore } from '../stores/feedback'

interface FocusTargets {
  dialog: () => HTMLDialogElement | null | undefined
  reserved: () => boolean
  focusContent: () => void
  focusSaved: () => void
}

function focusedControl(dialog?: HTMLDialogElement | null) {
  const active = document.activeElement
  return active === document.body || active === dialog ? undefined : active
}

export function useFeedbackFocus({ dialog, reserved, focusContent, focusSaved }: FocusTargets) {
  const feedback = useFeedbackStore()
  const visiblePost = computed(() => {
    const state = feedback.state
    return feedback.preview?.post ?? (state && state.kind !== 'draft' ? state.post : undefined)
  })
  const reading = computed(() => feedback.activity === 'reading')
  // Nach einer Ablehnung ist der Editor erst nach dem Nachlesen wieder bedienbar.
  const waiting = computed(() => feedback.activity === 'publishing' || (!visiblePost.value && feedback.locked))

  async function focusText(keepFocus = false) {
    await nextTick()
    if (keepFocus && focusedControl(dialog())) return
    if (!reserved()) focusContent()
  }

  async function restore(root: HTMLDialogElement, before: Element) {
    const disabled = before.matches(':disabled')
    await nextTick()
    if (!root.isConnected || reserved() || focusedControl(root)) return
    // Die Liste kann nach einem Lesefehler schon wieder bedienbar sein, obwohl der Editor noch gesperrt ist.
    if (before.isConnected && !before.matches(':disabled')) {
      if (disabled && before instanceof HTMLElement) before.focus()
      return
    }
    // Die Endemeldung kann vor dem Beginn des Nachlesens eintreffen. Erst nach
    // dem Rendern ist klar, ob nur noch die gesicherte Fassung bedienbar ist.
    if (!visiblePost.value && feedback.verifying && !feedback.sending && !feedback.blocked) return focusSaved()
    if (!waiting.value && (!before.isConnected || !reading.value)) focusContent()
  }

  // Die Liste ist auch bei sichtbarem Beitrag während des Nachlesens gesperrt.
  // Entfällt der bisherige Fokus, folgt er dem Beitrag. Sonst bleibt er beim freigegebenen Element.
  let pending: Element | undefined
  watch([visiblePost, () => feedback.issue, () => feedback.sending, () => feedback.verifying, waiting, reading], () => {
    const root = dialog()
    const active = focusedControl(root)
    const before = active ?? pending
    pending = undefined
    if (reserved() || !root || !before || (active && !root.contains(active))) return
    if (reading.value || waiting.value) pending = before
    return restore(root, before)
  })

  return { visiblePost, focusText }
}
