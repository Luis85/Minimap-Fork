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
import { createFeedbackInputs, type SendingUpdate } from './feedback-input'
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
  // Die Kontoprüfung sperrt schon die Zuordnung eines Treffers. Erst der gesicherte Versuch
  // hat eine Fassung, deren Versand die offenen Dialoge anzeigen können.
  const sending = new Map<string, number | undefined>()
  const drafts = createFeedbackDrafts(store, active)
  const inputs = createFeedbackInputs(drafts.save)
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
        if (preview.id === ref.id) forgetOffers(window)
      }
    }
    return result
  }

  function beginInput(window: ConnectionId, registration: number, leaving = () => false, update?: SendingUpdate) {
    // Auch beim selben Fenster darf eine neue Anmeldung keine alte Rückfrage übernehmen.
    forgetOffers(window)
    inputs.begin(window, registration, leaving, update)
  }

  function forget(window: ConnectionId): void {
    // Ein Abbruch kann den Adapter noch im selben Aufruf benachrichtigen.
    forgetOffers(window)
    inputs.forget(window)
  }

  function forgetOffers(window: ConnectionId) {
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
    // Ab jetzt darf nur noch dieser Beleg nachgesichert werden, keine frühere Wahl aus einem anderen Fenster.
    reviews.remove(attempt.id)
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
    check: ReturnType<typeof inputs.accountCheck>
  ): Promise<Outcome> {
    let saved: Reply<FeedbackDraft> | undefined
    const before = (at: number) => {
      if (saved || !valid()) return false
      saved = record(ref, post, at)
      if ('reason' in saved) return false
      // Ab jetzt gehört der Versand zum gesicherten Versuch, auch wenn der Dialog schließt.
      check.finish?.()
      const attempt = refOf(saved.value)
      sending.set(attempt.id, attempt.revision)
      inputs.report(attempt, true)
      return true
    }
    let reply
    try {
      reply = await github.create(post, before, check.signal)
    } catch {
      reply = { reason: 'unclear' } as const
    } finally {
      check.finish?.()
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
    if (reply.reason === 'unclear' || check.signal?.aborted) return { reason: 'unclear' }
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
    // Nach bestätigtem Neuladen läuft die alte Seite noch bis zur Navigation.
    const valid = () => !signal?.aborted && previews.get(window) === request && !inputs.leaving(window)
    active.add(preview.id)
    sending.set(preview.id, undefined)
    try {
      return await send(preview, post, valid, inputs.accountCheck(window, signal))
    } finally {
      const revision = sending.get(preview.id)
      sending.delete(preview.id)
      if (previews.get(window) === request) previews.delete(window)
      active.delete(preview.id)
      if (revision !== undefined) inputs.report({ id: preview.id, revision }, false)
    }
  }

  function applySearch(attempt: FeedbackDraft, action: ReturnType<ReviewRequest['decide']>): Outcome {
    if ('reason' in action) return action
    if ('review' in action) return { value: { draft: attempt, review: action.review } }
    // Ein anderer POST kann das Issue schon angelegt haben, während sein Beleg noch unterwegs ist.
    if (sending.size) return { reason: 'feedback-busy' }
    if ('issue' in action) return published(attempt, { issue: action.issue })
    const restored = drafts.transition(attempt, { kind: 'draft' })
    return 'reason' in restored ? restored : { value: { draft: restored.value } }
  }

  async function lookup(attempt: FeedbackDraft, search: ReviewRequest, signal?: AbortSignal): Promise<Outcome> {
    if (attempt.status.kind !== 'unclear') return { reason: 'feedback-locked' }
    const { post, attemptedAt } = attempt.status
    active.add(attempt.id)
    try {
      const found = await github.find(post, attemptedAt, signal)
      if (signal?.aborted) return { reason: 'unclear' }
      if (!search.current()) return { reason: 'expired' }
      if ('reason' in found) return found
      const assigned = drafts.assigned(attempt)
      if ('reason' in assigned) return assigned
      for (const { receipt } of unsaved.values()) assigned.value.add(receipt.issue.number)
      return applySearch(attempt, search.decide(found, assigned.value, attemptedAt))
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
  return {
    drafts: { list, read, save, remove },
    beginInput,
    isSending: ({ id, revision }: FeedbackRef) => sending.get(id) === revision,
    hasInput: inputs.has,
    saveInput: inputs.record,
    // Beim beschlossenen Beenden verfällt auch die Zustimmung einer laufenden Kontoprüfung.
    // Belege bereits begonnener Übermittlungen werden weiter gesichert.
    expirePreviews: () => previews.clear(),
    preview,
    publish,
    reconcile,
    forget,
    prepareRestart,
    restart
  }
}

export type FeedbackService = ReturnType<typeof createFeedbackService>
