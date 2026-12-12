import * as v from 'valibot'
import { isChainLimit, type Delivery, type DeliverySnapshot } from './delivery'
import { inboxIdSchema, type InboxMessage, type InboxSnapshot } from './model'

export const INBOX_OWNER = 'human:owner'
const note = v.pipe(v.string(), v.trim(), v.maxLength(8_000))

const recipient = v.pipe(v.string(), v.regex(/^agent:[a-z0-9]+(?:-[a-z0-9]+)*$/))
export const questionActionSchema = v.object({
  threadId: inboxIdSchema,
  messageId: inboxIdSchema,
  action: v.variant('kind', [
    v.object({
      kind: v.literal('answer'),
      option: v.optional(v.pipe(v.number(), v.safeInteger(), v.minValue(0))),
      note
    }),
    v.object({ kind: v.literal('forward'), recipient, note }),
    v.object({ kind: v.literal('advice'), recipient, note }),
    v.object({ kind: v.literal('dismiss'), reason: v.pipe(note, v.nonEmpty()), inform: v.boolean() })
  ])
})

export type QuestionAction = v.InferOutput<typeof questionActionSchema>
type Chat = InboxSnapshot['threads'][number]

export interface InboxAttentionItem {
  id: string
  threadId: string
  messageId: string
  kind: 'question' | 'decision_request' | 'permission-required' | 'failed' | 'uncertain' | 'approval' | 'limit'
  priority?: 'urgent' | 'normal' | 'low' | undefined
  title: string
}

function isQuestion(message: InboxMessage): boolean {
  return message.kind === 'question' || message.kind === 'decision_request'
}

/** Gelesene Fragen bleiben offen. Nur eine ausdrücklich verknüpfte Aktion des Empfängers schließt sie. */
export function openQuestions(messages: readonly InboxMessage[], recipient = INBOX_OWNER): InboxMessage[] {
  const sources = new Map(messages.map((message) => [message.id, message]))
  const closed = new Set<string>()
  for (const action of messages) {
    if (action.from !== recipient || !action.replyTo) continue
    const question = sources.get(action.replyTo)
    if (!question || !isQuestion(question) || !question.to.includes(recipient)) continue
    const linked = action.correlationId === question.correlationId
    const answered = ['response', 'decision'].includes(action.kind) && action.to.includes(question.from)
    const forwarded = action.questionAction === 'forward' && action.kind === 'question'
    const dismissed = action.questionAction === 'dismiss' && action.kind === 'status'
    if (linked && (answered || forwarded || dismissed)) closed.add(question.id)
  }
  return messages.filter(
    (message) =>
      message.from !== recipient && isQuestion(message) && message.to.includes(recipient) && !closed.has(message.id)
  )
}

export function forwardTargets(thread: Chat, question: InboxMessage, profiles: InboxSnapshot['profiles']): string[] {
  return profiles
    .filter(
      ({ id, activation, provider }) =>
        (activation !== 'disabled' || provider === 'mailbox') &&
        thread.participants.includes('agent:' + id) &&
        'agent:' + id !== question.from
    )
    .map(({ id }) => 'agent:' + id)
}

export function personalApproval(question: InboxMessage, rows: readonly Delivery[]) {
  return rows.some(
    (row) =>
      row.reason === 'permission-required' &&
      row.threadId === question.threadId &&
      row.messageId === question.replyTo &&
      'agent:' + row.recipient === question.from
  )
}

function needsIntervention(status: Delivery['status']) {
  return status === 'failed' || status === 'uncertain'
}

function deliveryAttentionKind({
  status,
  reason,
  attempt,
  coordinated
}: Delivery): InboxAttentionItem['kind'] | undefined {
  if (status === 'awaiting_approval') {
    if (reason === 'permission-contact-unavailable') return 'permission-required'
    return reason === 'permission-required' ? undefined : 'approval'
  }
  if (status === 'blocked' && isChainLimit(reason)) return 'limit'
  if ((attempt > 0 || coordinated) && needsIntervention(status)) return status
  return undefined
}

export function inboxAttention(
  snapshot: InboxSnapshot,
  delivery?: Pick<DeliverySnapshot, 'deliveries'>,
  deferred: Readonly<Record<string, number>> = {}
): InboxAttentionItem[] {
  const threads = snapshot.threads.filter(({ lifecycle }) => lifecycle === 'open')
  const sources = new Map<string, Chat>()
  const items = threads.flatMap((thread) => {
    for (const message of thread.messages) sources.set(message.id, thread)
    return openQuestions(thread.messages)
      .filter((m) => !deferred[m.id])
      .map((question): InboxAttentionItem => ({
        id: 'question:' + question.id + ':' + INBOX_OWNER,
        priority: question.question?.priority,
        threadId: thread.id,
        messageId: question.id,
        kind: question.kind === 'decision_request' ? 'decision_request' : 'question',
        title: thread.title
      }))
  })
  for (const row of delivery?.deliveries ?? []) {
    const kind = deliveryAttentionKind(row)
    if (!kind) continue
    const { id, threadId, messageId } = row
    const thread = sources.get(messageId)
    if (thread?.id !== threadId) continue
    items.push({ id: 'delivery:' + id, threadId, messageId, kind, title: thread.title })
  }
  const rank = { urgent: 0, normal: 1, low: 2 }
  return items.sort((a, b) => rank[a.priority ?? 'normal'] - rank[b.priority ?? 'normal'])
}
