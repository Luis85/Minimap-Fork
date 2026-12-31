import { defineStore } from 'pinia'
import { reactive } from 'vue'
import type { EntryPath, SessionId } from '../../../shared/brands'
import type { NativeDraft } from '../../../shared/contract/native'
import type { NativeDraftWrite } from '../../../shared/sessions/native-draft'
import type { NativeSteer } from '../../../shared/sessions/native-provider'
import type { NativeSnapshot } from '../../../shared/sessions/native-session'
import { api } from '../app/api'
import { newDraft, type Draft } from '../sessions/native-queue'
import { useEditingStore } from './editing'
import { useWorkContextSessionsStore } from './work-context-sessions'
export type { Draft, ReviewSource, PendingReview } from '../sessions/native-queue'

export const useNativeChatStore = defineStore('native-chat', () => {
  const drafts = reactive(new Map<SessionId, Draft>())
  function draftFor(id: SessionId): Draft {
    if (!drafts.has(id)) drafts.set(id, newDraft())
    return drafts.get(id)!
  }
  function existing(id: SessionId) {
    return drafts.get(id)
  }
  // Eine wartende Nachricht ginge nach dem Neustart nicht von selbst hinaus (remote-control/121).
  useEditingStore().addHold(() => [...drafts.values()].some(({ queue }) => queue.items.length > 0))
  const contexts = useWorkContextSessionsStore()
  /** Ein angehängter, unveränderter Grundkontext geht einmalig mit (M15, Ticket 58). */
  function start(input: NativeDraft, onLimit?: (reply: Awaited<ReturnType<typeof api.native.start>>) => Promise<void>) {
    return contexts.send(input, async (ready) => {
      const reply = await api.native.start(ready)
      // Bereits vor dem Nachladen der Arbeitsstände sichern. Geht dabei die Seite
      // verloren, bleibt genau diese Zeile bis zum ausdrücklichen Start stehen.
      if ('referenceCount' in reply) await onLimit?.(reply)
      return reply
    })
  }
  function resume(id: SessionId, unclear = false) {
    return api.native.resume(unclear ? { sessionId: id, confirmLost: true } : id)
  }
  /** Setzt mit der geänderten Anmeldung fort (mehrere-konten/20). */
  function acceptLogin(id: SessionId) {
    return api.native.acceptLogin(id)
  }
  function saveDraft(input: NativeDraftWrite) {
    return api.native.saveDraft(input)
  }
  /** Bis zu diesem Ereignis war der Verlauf im Fenster zu sehen (remote-control/294). */
  function seen(sessionId: SessionId, sequence: number) {
    api.native.seen({ sessionId, sequence })
  }
  function steer(input: NativeSteer) {
    return api.native.steer(input)
  }
  function interrupt({ sessionId, runId }: Extract<NativeSnapshot, { phase: 'active' }>) {
    return api.native.interrupt({ sessionId, runId })
  }
  function unsubscribe(id: SessionId) {
    api.native.unsubscribe(id)
  }
  function saveAnswer(path: EntryPath, text: string) {
    return api.preview.save({ path, text, expectedHash: null, overwrite: false })
  }
  function discardDraft(id: SessionId) {
    drafts.delete(id)
  }
  /**
   * Sessions, in denen „Ohne Rückfragen“ bestätigt ist (cli-aufrufe/40, Q11): einmal je Session, nur im Speicher
   * des Fensters, nie in einer Datei.
   */
  const confirmedFull = reactive(new Set<SessionId>())
  /** Sessions, deren übernommener Entwurf gleich nach dem Öffnen abgeht (rechte Seitenleiste). */
  const sendOnOpen = new Set<SessionId>()
  /** Der Entwurf vor dem Start wird zum Entwurf der neuen Session und geht ab, sobald ihr Chat bereit ist. */
  function handOver(from: SessionId, to: SessionId) {
    if (confirmedFull.delete(from)) confirmedFull.add(to)
    const draft = drafts.get(from)
    if (!draft) return
    drafts.delete(from)
    drafts.set(to, draft)
    sendOnOpen.add(to)
  }
  function takeSendOnOpen(id: SessionId) {
    return sendOnOpen.delete(id)
  }
  /** Geht beim Öffnen des Chats noch ein Auftrag ab? Dann öffnet ihn nur der Nutzer (agenten-zugriff/10). */
  const sendsOnOpen = (id: SessionId): boolean => sendOnOpen.has(id)
  return {
    remote: api.native.remote,
    mailCommand: api.native.mailCommand,
    verifyPreview: api.native.verifyPreview,
    /** Ein ausdrücklicher Auftrag zur nativen Verdichtung (Ticket 71); die Antwort ist das Protokoll. */
    compact: api.native.compact,
    compactAgain: api.native.compactAgain,
    compactionDone: api.native.compactionDone,
    saveHistory: api.native.saveHistory,
    saveDraft,
    steer,
    draftFor,
    existing,
    discardDraft,
    handOver,
    fullConfirmed: (id: SessionId) => confirmedFull.has(id),
    confirmFull: (id: SessionId) => void confirmedFull.add(id),
    takeSendOnOpen,
    sendsOnOpen,
    start,
    resume,
    acceptLogin,
    interrupt,
    seen,
    unsubscribe,
    saveAnswer
  }
})
