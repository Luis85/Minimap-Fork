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
  let discarded: { text: string | undefined; approved: boolean } | undefined
  let asking = false
  let pending: { revision: string | undefined; apply: () => void } | undefined
  function applyRefusal() {
    const refusal = pending
    pending = undefined
    refusal?.apply()
  }
  function stay() {
    discarded = undefined
    applyRefusal()
  }
  function discard(text: string, signal?: AbortSignal) {
    const decision = { text, approved: false }
    discarded = decision
    draft.onDiscard()
    if (!signal) return
    // Nur dieser Schließversuch darf das Verwerfen zurücknehmen. Eine ältere
    // Rückfrage in einem anderen Feld kann noch auf das Speichern warten.
    signal.addEventListener(
      'abort',
      () => {
        if (!draft.disposed() && !asking && discarded === decision) stay()
      },
      { once: true }
    )
    editing.onWindowApproved(signal, () => {
      if (draft.disposed() || discarded !== decision) return
      // Bleibt die App wegen eines anderen Fensters offen, kommt hier kein Abbruch an.
      decision.approved = true
      applyRefusal()
    })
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
        discard(before, signal)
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
      // Die neue Eingabe darf wieder gespeichert werden. Die noch ausstehende
      // Entscheidung dieses Fensters muss die zurückgestellte Ablehnung auflösen.
      if (discarded) discarded.text = undefined
    },
    discarded: () => discarded?.text === content(),
    // Die neue Kennung gehört zur abgewiesenen Zeile. Sie darf keine Sicherung
    // des beim Schließen verworfenen Eingabetexts auslösen.
    notePause(change: () => void) {
      const current = discarded?.text === content() ? discarded : undefined
      change()
      if (current) current.text = content()
      return !current
    },
    // Nach dem Weiterschreiben kann das Nachlesen die eigene Pause schon vor
    // der letzten Rückfrage bestätigen. Sie ist keine fremde Entwurfsfassung.
    confirmPause(revision: string) {
      if (!asking && discarded?.text === undefined && pending?.revision === revision) applyRefusal()
    },
    deferDuringQuestions(revision: string | undefined, apply: () => void) {
      if (!asking && (discarded?.text === undefined || discarded.approved)) return false
      pending = { revision, apply }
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
