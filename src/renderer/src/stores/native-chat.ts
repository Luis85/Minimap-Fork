import { defineStore } from 'pinia'
import { reactive } from 'vue'
import type { EntryPath, SessionId } from '../../../shared/brands'
import type { NativeDraft } from '../../../shared/contract/native'
import type { NativeDraftWrite } from '../../../shared/sessions/native-draft'
import type { NativeSteer } from '../../../shared/sessions/native-provider'
import type { NativeSnapshot } from '../../../shared/sessions/native-session'
import { api } from '../app/api'
import { newDraft, type Draft } from '../sessions/native-queue'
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
  function start(input: NativeDraft) {
    return api.native.start(input)
  }
  function resume(id: SessionId) {
    return api.native.resume(id)
  }
  function saveDraft(input: NativeDraftWrite) {
    return api.native.saveDraft(input)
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
  /** Sessions, deren übernommener Entwurf gleich nach dem Öffnen abgeht (rechte Seitenleiste). */
  const sendOnOpen = new Set<SessionId>()
  /** Der Entwurf vor dem Start wird zum Entwurf der neuen Session und geht ab, sobald ihr Chat bereit ist. */
  function handOver(from: SessionId, to: SessionId) {
    const draft = drafts.get(from)
    if (!draft) return
    drafts.delete(from)
    drafts.set(to, draft)
    sendOnOpen.add(to)
  }
  function takeSendOnOpen(id: SessionId) {
    return sendOnOpen.delete(id)
  }
  return {
    mailCommand: api.native.mailCommand,
    verifyPreview: api.native.verifyPreview,
    saveHistory: api.native.saveHistory,
    saveDraft,
    steer,
    draftFor,
    existing,
    discardDraft,
    handOver,
    takeSendOnOpen,
    start,
    resume,
    interrupt,
    unsubscribe,
    saveAnswer
  }
})
