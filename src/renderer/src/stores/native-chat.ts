import { defineStore } from 'pinia'
import { reactive } from 'vue'
import type { EntryPath, SessionId } from '../../../shared/brands'
import type { NativeDraft } from '../../../shared/contract/native'
import type { NativeSnapshot } from '../../../shared/sessions/native-session'
import { api } from '../app/api'

export interface Draft {
  attachments: File[]
  collisions: File[]
  references: NativeDraft['references']
  text: string
  quote: string
  options?: NativeDraft['options']
}

export const useNativeChatStore = defineStore('native-chat', () => {
  const drafts = reactive(new Map<SessionId, Draft>())
  function draftFor(id: SessionId): Draft {
    if (!drafts.has(id)) drafts.set(id, { text: '', quote: '', attachments: [], collisions: [], references: [] })
    return drafts.get(id)!
  }
  function start(input: NativeDraft) {
    return api.native.start(input)
  }
  function resume(id: SessionId) {
    return api.native.resume(id)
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
  return { draftFor, discardDraft, start, resume, interrupt, unsubscribe, saveAnswer }
})
