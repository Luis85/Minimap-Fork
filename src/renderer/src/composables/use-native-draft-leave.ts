import { onScopeDispose } from 'vue'
import type { PaneId } from '../../../shared/pane'
import { onPaneLeave } from '../frame/view-transitions'
import type { Draft } from '../sessions/native-queue'
import { useLeaveGuardsStore } from '../stores/leave-guards'
import { useEditingStore } from '../stores/editing'
import { m } from './use-i18n'

interface DraftLeave {
  value: Draft
  owns(): boolean
  drop(): void
  resume(): void
  content(): string
  needsSave(): boolean
  commit(): Promise<boolean>
  conflict(): boolean
  disposed(): boolean
  onDiscard(): void
}

interface Discard {
  text: string | undefined
  approved: boolean
  view: DraftLeave
}

// Der Tab kann während einer Dateisicherung ausgehängt und wieder angezeigt werden.
// Die Entscheidung gehört dem Entwurf, bis der Schließversuch tatsächlich endet.
const checking = new WeakSet<Draft>()
const closing = new WeakMap<Draft, Discard>()

/** Verwerfen gilt für den angegebenen Text und den laufenden Schließversuch.
 * Bleibt der Chat offen, darf eine inzwischen eingetroffene Ablehnung die Zeile wieder anhalten. */
export function useNativeDraftLeave(draft: DraftLeave, pane?: PaneId) {
  const { value, content, needsSave, commit } = draft
  const editing = useEditingStore()
  let discarded = closing.get(value)
  if (discarded) discarded.view = draft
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
  function finish(decision: Discard, allowed: boolean) {
    if (closing.get(value) !== decision) return
    closing.delete(value)
    const { view } = decision
    if (!view.owns()) return
    if (allowed) {
      decision.approved = true
      if (view.disposed() && decision.text === content()) view.drop()
      return
    }
    const resume = decision.text !== undefined && (view !== draft || !pending)
    decision.text = undefined
    stay()
    if (resume) view.resume()
  }
  function discard(text: string, signal?: AbortSignal) {
    const decision = { text, approved: false, view: draft }
    closing.delete(value)
    discarded = decision
    draft.onDiscard()
    if (!signal) return
    if (pane && onPaneLeave(signal, pane, (left) => finish(decision, left))) {
      closing.set(value, decision)
      signal.addEventListener('abort', () => finish(decision, false), { once: true })
      return
    }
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
    // Schon während der ersten Sicherung darf derselbe Entwurf nur einmal
    // fragen. Danach gilt die Antwort bis zum Ende des Schließversuchs.
    if (checking.has(value) || closing.get(value)?.text === content()) return false
    checking.add(value)
    try {
      return await decide(signal)
    } finally {
      checking.delete(value)
    }
  }
  async function decide(signal?: AbortSignal) {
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
  } else {
    onScopeDispose(editing.addLeaveCheck((_revoke, _acknowledge, _reloads, signal) => confirmLeave(signal), needsSave))
  }
  return {
    changed() {
      // Die neue Eingabe darf wieder gespeichert werden. Die noch ausstehende
      // Entscheidung dieses Fensters muss die zurückgestellte Ablehnung auflösen.
      if (discarded) discarded.text = undefined
    },
    discarded: () => discarded?.text === content(),
    leave() {
      if (discarded?.text !== content()) return false
      if (draft.disposed() && closing.get(value) !== discarded && draft.owns()) draft.drop()
      return true
    },
    // Die neue Kennung der abgewiesenen Zeile kann auch beim Wiederöffnen
    // eintreffen. Sie darf den verworfenen Eingabetext nicht mitsichern.
    keepDiscard(change: () => void) {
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
