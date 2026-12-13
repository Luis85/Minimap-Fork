import type { NativeDraft } from '../../../shared/contract/native'
import type { NativeEvent, NativeSnapshot } from '../../../shared/sessions/native-session'
import type { NativeCapabilities } from '../../../shared/sessions/native-provider'
import { imageFile } from '../../../shared/sessions/native-context'

export interface ReviewSource {
  path: string
  source: string
  version: string
  notes: { id: string; version: string }[]
}

export interface PendingReview extends ReviewSource {
  expected: string | null
  sequence: number
  state: 'ready' | 'pending' | 'outdated' | 'unclear'
}

interface Message {
  attachments: File[]
  references: NativeDraft['references']
  text: string
  quote: string
  options: NativeDraft['options']
}

export interface Draft extends Omit<Message, 'options'> {
  review?: PendingReview
  options?: NativeDraft['options']
  collisions: File[]
  pins: NativeDraft['references']
  queue: {
    items: (Message & { id: string })[]
    waiting: string | null
    sending: boolean
    failed: boolean
  }
}

export function newDraft(): Draft {
  return {
    text: '',
    quote: '',
    attachments: [],
    collisions: [],
    references: [],
    pins: [],
    queue: { items: [], waiting: null, sending: false, failed: false }
  }
}

export function canPrepare(draft: Draft, capabilities?: NativeCapabilities) {
  if (!draft.text.trim() || draft.collisions.length || !draft.options || !capabilities) return false
  return (
    !draft.attachments.some((file) => imageFile.test(file.name)) ||
    !!capabilities.models.find((model) => model.id === draft.options?.model)?.images
  )
}

export function capture(draft: Draft, options: Message['options']): Message {
  return {
    text: draft.text,
    quote: draft.quote,
    attachments: [...draft.attachments],
    references: [...draft.references],
    options: { ...options }
  }
}

export function consume(draft: Draft, message: Message) {
  if (draft.text === message.text) draft.text = ''
  if (draft.quote === message.quote) draft.quote = ''
  draft.attachments = draft.attachments.filter((file) => !message.attachments.includes(file))
  draft.references = draft.references.filter((item) => !message.references.includes(item))
}

export function enqueue(draft: Draft, state: NativeSnapshot) {
  if (draft.review || state.phase !== 'active' || draft.options?.profile !== 'read-only') return
  const { queue } = draft
  const message = capture(draft, draft.options)
  if (!queue.items.length && !state.pending.length && !state.control) queue.waiting = state.runId
  queue.items.push({ ...message, id: crypto.randomUUID() })
  consume(draft, message)
}

export function removeQueued({ queue }: Draft, index: number) {
  if (queue.sending) return
  queue.items.splice(index, 1)
  if (index === 0) queue.failed = false
  if (!queue.items.length) queue.waiting = null
}

function progress(event: NativeEvent) {
  if (event.kind === 'unknown-message') return !event.interactive
  if (event.kind === 'tool') return ['running', 'completed'].includes(event.tool.status) && !event.tool.exitCode
  return event.kind === 'text-delta' || event.kind === 'context-usage'
}

/** Nur lückenlos und live beobachtete Abschlüsse können den nächsten Auftrag auslösen. */
export function advanceQueue(queue: Draft['queue'], event: NativeEvent): NativeDraft['after'] {
  if (!queue.waiting) return
  if (event.kind === 'completed' && event.runId === queue.waiting) {
    queue.waiting = null
    return { runId: event.runId, sequence: event.sequence }
  }
  if (!progress(event)) queue.waiting = null
}
