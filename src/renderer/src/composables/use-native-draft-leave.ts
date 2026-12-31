import { onScopeDispose } from 'vue'
import type { PaneId } from '../../../shared/pane'
import { useEditingStore } from '../stores/editing'
import { useLeaveGuardsStore } from '../stores/leave-guards'
import { m } from './use-i18n'

interface DraftLeave {
  content(): string
  needsSave(): boolean
  commit(): Promise<boolean>
  conflict(): boolean
  disposed(): boolean
  onDiscard(): void
}

/** Verwerfen gilt für den angegebenen Text und den laufenden Schließversuch.
 * Bleibt der Chat offen, darf eine inzwischen eingetroffene Ablehnung die Zeile wieder anhalten. */
export function useNativeDraftLeave(pane: PaneId | undefined, draft: DraftLeave) {
  const { content, needsSave, commit } = draft
  const editing = useEditingStore()
  let discarded: { text: string } | undefined
  let asking = false
  let refusalOnStay: (() => void) | undefined
  function stay() {
    discarded = undefined
    const handle = refusalOnStay
    refusalOnStay = undefined
    handle?.()
  }
  async function askLeave() {
    asking = true
    try {
      return await editing.ask(draftQuestion(draft.conflict()))
    } finally {
      asking = false
    }
  }
  async function confirmLeave(signal?: AbortSignal) {
    while (needsSave()) {
      if (await commit()) return true
      const before = content()
      const choice = await askLeave()
      if (choice === 'discard' && before === content()) {
        // Nur dieser Schließversuch kann das Verwerfen zurücknehmen. Eine ältere
        // Rückfrage in einem anderen Feld kann noch auf das Speichern warten.
        const decision = { text: before }
        discarded = decision
        signal?.addEventListener(
          'abort',
          () => {
            if (!draft.disposed() && !asking && (!discarded || discarded === decision)) stay()
          },
          { once: true }
        )
        draft.onDiscard()
        return true
      }
      stay()
      if (choice === 'cancel') return false
    }
    return true
  }
  if (pane) {
    const guards = useLeaveGuardsStore()
    guards.registerLeaveGuard(pane, confirmLeave, needsSave)
    onScopeDispose(() => guards.unregisterLeaveGuard(pane, confirmLeave))
  } else
    onScopeDispose(editing.addLeaveCheck((_revoke, _acknowledge, _reloads, signal) => confirmLeave(signal), needsSave))

  return {
    changed() {
      discarded = undefined
    },
    discarded: () => discarded?.text === content(),
    deferUntilStay(handle: () => void) {
      if (!asking && discarded === undefined) return false
      refusalOnStay = handle
      return true
    }
  }
}

function draftQuestion(conflict: boolean) {
  const text = m().nativeChat.queue
  return {
    message: text.leaveUnsaved,
    detail: conflict ? text.conflict : text.leaveDetail,
    choices: [
      ...(!conflict ? [{ id: 'retry', label: text.saveAgain }] : []),
      { id: 'cancel', label: text.returnToDraft },
      { id: 'discard', label: text.discardChanges }
    ],
    defaultId: 'cancel',
    cancelId: 'cancel'
  }
}
