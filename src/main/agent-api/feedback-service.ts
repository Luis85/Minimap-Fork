/** Eine Zustimmung je Fenster, ein laufender Versand oder Abgleich je Rückmeldung (release/08). */
import { randomUUID } from 'node:crypto'
import type { ConnectionId } from '../../shared/brands'
import {
  feedbackTooLong,
  refOf,
  type FeedbackAccount,
  type FeedbackDraft,
  type FeedbackDraftFailure,
  type FeedbackFields,
  type FeedbackIssue,
  type FeedbackPost,
  type FeedbackRef
} from '../../shared/feedback'
import type { FeedbackDraftStore } from '../ports/feedback-drafts'
import type { FeedbackFailure, FeedbackGitHub } from '../ports/feedback-github'
import { createFeedbackDrafts } from './feedback-drafts'

type Wording = { title: string; body: string }
interface Parts {
  store: FeedbackDraftStore
  github: FeedbackGitHub
  text: (fields: FeedbackFields) => Wording | undefined
}

type Reason =
  | FeedbackDraftFailure
  | FeedbackFailure
  | 'feedback-incomplete'
  | 'feedback-too-long'
  | 'expired'
  | 'unclear'
type Reply<T> = { value: T } | { reason: Reason }
type Preview = { token: string; post: FeedbackPost }
type Receipt = { issue: FeedbackIssue; postedBy?: FeedbackAccount }
type Outcome = Reply<{ draft: FeedbackDraft; unsaved?: Receipt }>

/** Alle Fenster eines Profils teilen den Dienst. Die Zustimmung überlebt weder Fenster noch Neustart. */
export function createFeedbackService({ store, github, text }: Parts) {
  const active = new Set<string>()
  const drafts = createFeedbackDrafts(store, active)
  const unsaved = new Map<string, { revision: number; receipt: Receipt }>()
  const previews = new Map<ConnectionId, FeedbackRef & { token: string; post?: FeedbackPost }>()

  function remove(ref: FeedbackRef) {
    const result = drafts.remove(ref)
    if ('value' in result) {
      unsaved.delete(ref.id)
      for (const [window, preview] of previews) {
        if (preview.id === ref.id) forget(window)
      }
    }
    return result
  }

  function forget(window: ConnectionId): void {
    previews.delete(window)
  }

  function current({ id, revision }: FeedbackRef): Reply<FeedbackDraft> {
    if (active.has(id)) return { reason: 'feedback-busy' }
    const row = drafts.read(id)
    if ('reason' in row) return row
    if (row.value.revision !== revision) return { reason: 'feedback-changed' }
    return row
  }

  function wording(ref: FeedbackRef): Reply<Wording> {
    const row = current(ref)
    if ('reason' in row) return row
    if (row.value.status.kind !== 'draft') return { reason: 'feedback-locked' }
    const value = text(row.value.fields)
    if (!value) return { reason: 'feedback-incomplete' }
    // Ein Sprachwechsel kann selbst bei unverändertem Entwurf die Überschriften verlängern.
    return feedbackTooLong(value) ? { reason: 'feedback-too-long' } : { value }
  }

  async function preview(window: ConnectionId, ref: FeedbackRef, signal?: AbortSignal): Promise<Reply<Preview>> {
    // Schon eine erfolglose neue Anfrage verdrängt die vorherige, auch während der Kontoabfrage.
    const request = { ...refOf(ref), token: randomUUID() }
    previews.set(window, request)
    if (signal?.aborted) return { reason: 'expired' }
    const before = wording(request)
    if ('reason' in before) return before
    let account
    try {
      account = await github.account(signal)
    } catch {
      account = { reason: 'unavailable' } as const
    }
    if (signal?.aborted || previews.get(window) !== request) return { reason: 'expired' }
    if ('reason' in account) return account
    const latest = wording(request)
    if ('reason' in latest) return latest
    const { title, body } = latest.value
    const post = { title, body, author: { ...account.value } }
    previews.set(window, { ...request, post })
    return { value: { token: request.token, post: structuredClone(post) } }
  }

  /** Ein bestätigter Link gilt für alle Fenster, auch solange das Profil nur den offenen Versuch kennt. */
  function published(attempt: FeedbackDraft, receipt: Receipt): Outcome {
    const saved = drafts.transition(attempt, { kind: 'published', ...receipt })
    if ('reason' in saved) {
      unsaved.set(attempt.id, { revision: attempt.revision, receipt: structuredClone(receipt) })
      return { value: { draft: attempt, unsaved: receipt } }
    }
    unsaved.delete(attempt.id)
    return { value: { draft: saved.value } }
  }

  async function send(attempt: FeedbackDraft, post: FeedbackPost, signal?: AbortSignal): Promise<Outcome> {
    let reply
    try {
      reply = await github.create(post, signal)
    } catch {
      return { reason: 'unclear' }
    }
    if ('value' in reply) {
      const { value: issue, postedBy } = reply
      return published(attempt, { issue, ...(postedBy && { postedBy }) })
    }
    if (reply.reason === 'unclear' || signal?.aborted) return { reason: 'unclear' }
    const restored = drafts.transition(attempt, { kind: 'draft' })
    return 'reason' in restored ? restored : reply
  }

  async function publish(
    window: ConnectionId,
    input: FeedbackRef & { token: string },
    signal?: AbortSignal
  ): Promise<Outcome> {
    const preview = previews.get(window)
    if (!preview?.post || preview.token !== input.token) return { reason: 'expired' }
    forget(window)
    if (signal?.aborted || preview.id !== input.id || preview.revision !== input.revision) return { reason: 'expired' }
    const latest = wording(preview)
    if ('reason' in latest) return latest
    const { post } = preview
    if (latest.value.title !== post.title || latest.value.body !== post.body) return { reason: 'expired' }

    // Erst der dauerhaft offene Versuch erlaubt den POST. Es gibt hier keinen zweiten Sendeweg.
    const attempt = drafts.transition(preview, { kind: 'unclear', post })
    if ('reason' in attempt) return attempt
    active.add(preview.id)
    try {
      return await send(attempt.value, post, signal)
    } finally {
      active.delete(preview.id)
    }
  }

  /** Nach der Suche prüfen und im selben synchronen Schritt festhalten. Alle Fenster teilen diesen Dienst. */
  function foundIssue(attempt: FeedbackDraft, issue: FeedbackIssue): Outcome {
    for (const [id, known] of unsaved) {
      if (id !== attempt.id && known.receipt.issue.number === issue.number) return { reason: 'ambiguous' }
    }
    const unique = drafts.uniqueMatch(attempt, issue.number)
    if ('reason' in unique) return unique
    return unique.value ? published(attempt, { issue }) : { reason: 'ambiguous' }
  }

  /** Nur die ausdrücklich angeforderte, vollständige Suche ohne Treffer gibt den Entwurf wieder frei. */
  async function reconcile(ref: FeedbackRef, signal?: AbortSignal): Promise<Outcome> {
    if (signal?.aborted) return { reason: 'expired' }
    const row = current(ref)
    if ('reason' in row) return row
    const attempt = row.value
    if (attempt.status.kind !== 'unclear') return { reason: 'feedback-locked' }
    const known = unsaved.get(attempt.id)
    if (known?.revision === attempt.revision) return published(attempt, known.receipt)
    const before = drafts.removedReceipts()
    active.add(attempt.id)
    try {
      const found = await github.find(attempt.status.post, signal)
      if ('reason' in found) return found
      if (found.value !== null) {
        if (before !== drafts.removedReceipts()) return { reason: 'ambiguous' }
        return foundIssue(attempt, found.value)
      }
      if (signal?.aborted) return { reason: 'unclear' }
      const restored = drafts.transition(attempt, { kind: 'draft' })
      return 'reason' in restored ? restored : { value: { draft: restored.value } }
    } catch {
      return { reason: 'unavailable' }
    } finally {
      active.delete(attempt.id)
    }
  }

  const { list, read, save } = drafts
  return { drafts: { list, read, save, remove }, preview, publish, reconcile, forget }
}

export type FeedbackService = ReturnType<typeof createFeedbackService>
