import { computed, ref } from 'vue'
import type { ChatDraft, ChatWriteResult, SendChatMessage } from '../../../shared/agent-inbox/chat-writes'
import type { InboxMessage } from '../../../shared/agent-inbox/model'
import type { AgentProfile } from '../../../shared/agent-profiles/model'
import { activeRecipients, initialRecipients, insertMention } from '../agent-inbox/composer'
import { INBOX_OWNER, type InboxThread } from '../agent-inbox/threads'
import { createBusy } from './use-busy'

/** Die Entwürfe je Chat (Store `inbox-drafts`) und das Senden; die Komponente reicht sie herein. */
export interface ComposerServices {
  get: (threadId: string) => ChatDraft | null | undefined
  set: (threadId: string, value: ChatDraft) => void
  save: (threadId: string) => Promise<boolean>
  clear: (threadId: string) => Promise<unknown>
  send: (input: SendChatMessage) => Promise<ChatWriteResult>
}

/**
 * Entwurf und Senden im Eingabefeld eines Chats (infrastructure/24). Jede Änderung legt den Entwurf mit
 * neuem Schlüssel gegen doppeltes Senden ab. „Senden“ sichert erst; ändert sich der Entwurf
 * währenddessen, sendet es nicht. Nach dem Senden wird der Entwurf nur geleert, wenn er noch der
 * gesendete ist.
 */
export function useInboxComposer(
  thread: () => InboxThread,
  profiles: () => readonly AgentProfile[],
  services: ComposerServices
) {
  const { busy, run } = createBusy()
  const failed = ref(false)
  const all = computed(() => activeRecipients(thread(), profiles()))
  const options = computed(() => [
    ...all.value,
    ...thread().participants.filter((id) => id.startsWith('human:') && id !== INBOX_OWNER)
  ])
  const draft = computed<ChatDraft>(
    () =>
      services.get(thread().id) ?? {
        body: '',
        to: initialRecipients(thread(), all.value),
        kind: 'message',
        expectsResponse: false,
        references: []
      }
  )
  const receivers = computed(() =>
    draft.value.round ? all.value : draft.value.to.filter((id) => options.value.includes(id))
  )
  const canSend = computed(() => !busy.value && !!draft.value.body.trim() && receivers.value.length > 0)

  function patch(change: Partial<ChatDraft>): void {
    services.set(thread().id, { ...draft.value, ...change, idempotencyKey: crypto.randomUUID() })
  }

  function removeRecipient(id: string): void {
    patch({ to: receivers.value.filter((entry) => entry !== id), round: false })
  }

  /** Nimmt `id` dazu; `at` ist die Stelle eines getippten „@“. Liefert die Stelle für die Schreibmarke. */
  function addRecipient(id: string, at: number | undefined): number | undefined {
    const { body, caret } = insertMention(draft.value.body, at, id)
    patch({ body, to: Array.from(new Set([...receivers.value, id])), round: false })
    return caret
  }

  /** Antwortet auf `message` oder leitet sie weiter (ohne Empfänger, ihr Text unter dem Entwurf). */
  function reply(message: InboxMessage, forward = false): void {
    const target = options.value.includes(message.from) ? [message.from] : []
    patch({
      replyTo: message.id,
      expectsResponse: false,
      continuation: 'none',
      kind: 'message',
      to: forward ? [] : target,
      round: false,
      body: forward ? [draft.value.body, message.body].filter(Boolean).join('\n\n') : draft.value.body
    })
  }

  function startRound(): void {
    patch({ round: true, to: all.value })
  }

  async function sendDraft(threadId: string): Promise<void> {
    failed.value = false
    if (!draft.value.idempotencyKey) patch({})
    const sent = draft.value
    await services.save(threadId)
    if (services.get(threadId) !== sent) return
    const result = await services.send({ ...sent, to: receivers.value, threadId })
    if ('reason' in result) failed.value = true
    else if (services.get(threadId) === sent) await services.clear(threadId)
  }

  async function send(): Promise<void> {
    if (!canSend.value) return
    await run(() => sendDraft(thread().id))
  }

  async function saveDraft(): Promise<void> {
    if (!busy.value && !(await services.save(thread().id))) failed.value = true
  }

  return {
    busy,
    failed,
    all,
    options,
    draft,
    receivers,
    canSend,
    patch,
    removeRecipient,
    addRecipient,
    reply,
    startRound,
    send,
    saveDraft
  }
}
