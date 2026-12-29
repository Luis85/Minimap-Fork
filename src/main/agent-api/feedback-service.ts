/** Eine Zustimmung je Fenster, ein laufender Versand oder Abgleich je Rückmeldung (release/08). */
import { randomUUID } from 'node:crypto'
import type { ConnectionId } from '../../shared/brands'
import {
  feedbackTooLong,
  refOf,
  validFeedbackTime,
  type FeedbackAccount,
  type FeedbackDraft,
  type FeedbackDraftFailure,
  type FeedbackFields,
  type FeedbackIssue,
  type FeedbackPost,
  type FeedbackRef,
  type FeedbackReview
} from '../../shared/feedback'
import type { FeedbackDraftStore } from '../ports/feedback-drafts'
import type { FeedbackFailure, FeedbackGitHub } from '../ports/feedback-github'
import { createFeedbackDrafts } from './feedback-drafts'
import { createFeedbackRestart } from './feedback-restart'
import { createFeedbackReviews, type FeedbackLookup, type ReviewRequest } from './feedback-reviews'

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
  | 'feedback-wait'
  | 'feedback-title'
  | 'expired'
  | 'unclear'
type Reply<T> = { value: T } | { reason: Reason }
type Preview = { token: string; post: FeedbackPost }
type Receipt = { issue: FeedbackIssue; postedBy?: FeedbackAccount }
type Outcome = Reply<{ draft: FeedbackDraft; unsaved?: Receipt; review?: FeedbackReview }>

function matches(current: Wording, post: FeedbackPost) {
  return current.title === post.title && current.body === post.body
}

/** Alle Fenster eines Profils teilen den Dienst. Die Zustimmung überlebt weder Fenster noch Neustart. */
export function createFeedbackService({ store, github, text }: Parts) {
  const active = new Set<string>()
  let sending = 0
  const drafts = createFeedbackDrafts(store, active)
  const unsaved = new Map<string, { revision: number; receipt: Receipt }>()
  const previews = new Map<ConnectionId, FeedbackRef & { token: string; post?: FeedbackPost }>()

  const reviews = createFeedbackReviews()
  const recovery = createFeedbackRestart(
    store,
    () => active.size > 0 || unsaved.size > 0,
    () => {
      previews.clear()
      reviews.clear()
    }
  )

  /** Auch ein anderes Fenster muss vor dem Löschen den noch ungesicherten Link sehen können. */
  function read(id: string): { value: FeedbackDraft; unsaved?: Receipt } | { reason: FeedbackDraftFailure } {
    const row = drafts.read(id)
    if ('reason' in row) return row
    const known = unsaved.get(id)
    if (known?.revision !== row.value.revision) return row
    return { ...row, unsaved: structuredClone(known.receipt) }
  }

  function remove(ref: FeedbackRef, confirmedIssue?: number) {
    const known = unsaved.get(ref.id)
    if (known?.revision === ref.revision && known.receipt.issue.number !== confirmedIssue)
      return { reason: 'feedback-changed' } as const
    const result = drafts.remove(ref)
    if ('value' in result) {
      unsaved.delete(ref.id)
      reviews.remove(ref.id)
      for (const [window, preview] of previews) {
        if (preview.id === ref.id) forget(window)
      }
    }
    return result
  }

  function forget(window: ConnectionId): void {
    previews.delete(window)
    reviews.forget(window)
    recovery.forget(window)
  }

  function current({ id, revision }: FeedbackRef): Reply<FeedbackDraft> {
    if (active.has(id)) return { reason: 'feedback-busy' }
    const row = drafts.read(id)
    if ('reason' in row) return row
    if (row.value.revision !== revision) return { reason: 'feedback-changed' }
    return row
  }

  function compose(row: FeedbackDraft): Reply<Wording> {
    if (row.status.kind !== 'draft') return { reason: 'feedback-locked' }
    const value = text(row.fields)
    if (!value) return { reason: 'feedback-incomplete' }
    if (/[\r\n\v\f\u0085\u2028\u2029]/u.test(value.title)) return { reason: 'feedback-title' }
    return feedbackTooLong(value) ? { reason: 'feedback-too-long' } : { value }
  }

  function wording(ref: FeedbackRef): Reply<Wording> {
    const row = current(ref)
    return 'reason' in row ? row : compose(row.value)
  }

  async function preview(window: ConnectionId, ref: FeedbackRef, signal?: AbortSignal): Promise<Reply<Preview>> {
    if (signal?.aborted) return { reason: 'expired' }
    // Schon eine erfolglose neue Anfrage verdrängt die vorherige, auch während der Kontoabfrage.
    const request = { ...refOf(ref), token: randomUUID() }
    previews.set(window, request)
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

  /** Das Konto ist geprüft. Erst ein dauerhaft gespeicherter Versuch erlaubt dem Adapter den POST. */
  function record(ref: FeedbackRef, post: FeedbackPost, attemptedAt: number): Reply<FeedbackDraft> {
    if (!validFeedbackTime(attemptedAt)) return { reason: 'feedback-send-clock' }
    const row = drafts.read(ref.id)
    if ('reason' in row) return row
    if (row.value.revision !== ref.revision) return { reason: 'feedback-changed' }
    const checked = compose(row.value)
    if ('reason' in checked) return checked
    if (!matches(checked.value, post)) return { reason: 'expired' }
    return drafts.transition(ref, { kind: 'unclear', post, attemptedAt })
  }

  async function send(
    ref: FeedbackRef,
    post: FeedbackPost,
    valid: () => boolean,
    signal?: AbortSignal
  ): Promise<Outcome> {
    let saved: Reply<FeedbackDraft> | undefined
    const before = (at: number) => {
      if (saved || !valid()) return false
      saved = record(ref, post, at)
      return 'value' in saved
    }
    let reply
    try {
      reply = await github.create(post, before, signal)
    } catch {
      reply = { reason: 'unclear' } as const
    }
    if (!saved) {
      if (!valid()) return { reason: 'expired' }
      return { reason: 'reason' in reply && reply.reason !== 'unclear' ? reply.reason : 'unavailable' }
    }
    if ('reason' in saved) return saved
    const attempt = saved.value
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
    previews.delete(window)
    if (signal?.aborted || preview.id !== input.id || preview.revision !== input.revision) return { reason: 'expired' }
    const latest = wording(preview)
    if ('reason' in latest) return latest
    const { post } = preview
    if (!matches(latest.value, post)) return { reason: 'expired' }

    // Während der Kontoabfrage darf ein Fensterschluss die Zustimmung noch zurücknehmen.
    const request = { ...refOf(preview), token: preview.token }
    previews.set(window, request)
    // Ein inzwischen entfernter Beleg könnte neuer sein als die verzögerte Antwort der Kontoabfrage.
    const before = drafts.removedReceipts()
    const valid = () => !signal?.aborted && previews.get(window) === request && before === drafts.removedReceipts()
    active.add(preview.id)
    sending++
    try {
      return await send(preview, post, valid, signal)
    } finally {
      sending--
      if (previews.get(window) === request) previews.delete(window)
      active.delete(preview.id)
    }
  }

  /** Ein bereits gesicherter oder noch ungesicherter Link gehört nur einem Entwurf. */
  function unique(attempt: FeedbackDraft, issue: FeedbackIssue, confirmed = false): Reply<boolean> {
    for (const [id, known] of unsaved) {
      if (id !== attempt.id && known.receipt.issue.number === issue.number) return { value: false }
    }
    return drafts.uniqueMatch(attempt, issue.number, confirmed)
  }

  function applySearch(attempt: FeedbackDraft, action: ReturnType<ReviewRequest['decide']>): Outcome {
    if ('reason' in action) return action
    if ('review' in action) return { value: { draft: attempt, review: action.review } }
    if ('issue' in action) {
      // GitHub kann das Issue schon zeigen, bevor ein anderer POST seinen Beleg liefert.
      // Erst dieser Beleg entscheidet, welchem Entwurf die Nummer gehört.
      if (sending) return { reason: 'feedback-busy' }
      if (action.manual) {
        const allowed = unique(attempt, action.issue, true)
        if ('reason' in allowed) return allowed
        if (!allowed.value) return { reason: 'ambiguous' }
      }
      return published(attempt, { issue: action.issue })
    }
    const restored = drafts.transition(attempt, { kind: 'draft' })
    return 'reason' in restored ? restored : { value: { draft: restored.value } }
  }

  async function lookup(attempt: FeedbackDraft, search: ReviewRequest, signal?: AbortSignal): Promise<Outcome> {
    if (attempt.status.kind !== 'unclear') return { reason: 'feedback-locked' }
    const { post, attemptedAt } = attempt.status
    const before = drafts.removedReceipts()
    const inFlight = sending
    active.add(attempt.id)
    try {
      const found = await github.find(post, attemptedAt, signal)
      if (signal?.aborted) return { reason: 'unclear' }
      if (!search.current()) return { reason: 'expired' }
      if (before !== drafts.removedReceipts()) return { reason: 'ambiguous' }
      // Ein neu begonnener Versand kann die laufende Suche schon beeinflussen, noch bevor sein Beleg vorliegt.
      if (sending > inFlight) return { reason: 'feedback-busy' }
      const single = 'value' in found && found.value ? unique(attempt, found.value) : { value: false }
      if ('reason' in single) return single
      return applySearch(attempt, search.decide(found, single.value, attemptedAt))
    } catch {
      return { reason: 'unavailable' }
    } finally {
      active.delete(attempt.id)
    }
  }

  /** Jeder Klick, auch auf eine frühere Auswahl, verlangt eine neue vollständige Suche. */
  async function reconcile(window: ConnectionId, input: FeedbackLookup, signal?: AbortSignal): Promise<Outcome> {
    if (signal?.aborted) return { reason: 'expired' }
    if (active.has(input.id)) return { reason: 'feedback-busy' }
    const search = reviews.begin(window, input)
    if ('reason' in search) return search
    const row = current(input)
    if ('reason' in row) return row
    const attempt = row.value
    const known = unsaved.get(attempt.id)
    if (known?.revision === attempt.revision) return published(attempt, known.receipt)
    return lookup(attempt, search, signal)
  }

  const { list, save } = drafts
  const { prepareRestart, restart } = recovery
  return { drafts: { list, read, save, remove }, preview, publish, reconcile, forget, prepareRestart, restart }
}
