/** Eine Suche kann den Nutzer vor die Wahl stellen. Die Antwort gilt nur für dieselben erneut geprüften Links. */
import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import type { ConnectionId } from '../../shared/brands'
import {
  refOf,
  validFeedbackTime,
  type FeedbackCandidate,
  type FeedbackDecision,
  type FeedbackDraft,
  type FeedbackIssue,
  type FeedbackRef,
  type FeedbackReview
} from '../../shared/feedback'
import type { FeedbackChecked, FeedbackFailure } from '../ports/feedback-github'

export type FeedbackLookup = FeedbackRef & { decision?: FeedbackDecision }
type Selection = { review: FeedbackReview; fingerprint: string | undefined }
type Request = FeedbackRef & { selection?: Selection }
type Refusal = { reason: FeedbackFailure | 'feedback-wait' | 'feedback-changed' | 'expired' }
type Action = Refusal | { issue: FeedbackIssue; manual: boolean } | { release: true } | { review: FeedbackReview }
export type ReviewRequest = {
  current: () => boolean
  decide: (answer: FeedbackChecked, unique: boolean, attemptedAt: number | undefined) => Action
}

function permission(attemptedAt: number | undefined, checkedAt: number | undefined, empty: boolean) {
  if (attemptedAt === undefined || checkedAt === undefined || !validFeedbackTime(checkedAt))
    return { canRelease: empty, timeUnknown: true }
  // Date liefert nur Sekunden. Bei genau zehn Minuten kann noch ein Sekundenbruchteil fehlen.
  return { canRelease: checkedAt - attemptedAt > 600_000, timeUnknown: false }
}

function verify(request: Request | undefined, input: FeedbackLookup): Refusal | undefined {
  const { id, revision, decision } = input
  if (!decision) return
  if (request?.id !== id || request.revision !== revision) return { reason: 'expired' }
  const offered = request.selection?.review
  if (!offered || offered.token !== decision.token) return { reason: 'expired' }
  if (decision.kind === 'none') return offered.canRelease ? undefined : { reason: 'feedback-wait' }
  if (!offered.candidates.some((item) => item.number === decision.number && item.own)) return { reason: 'expired' }
  return
}

function confirm(choice: FeedbackDecision, prior: Selection, current: Selection): Action {
  const { candidates, canRelease } = current.review
  // Auch bei unveränderten Links können der Text und damit die Zuordnung inzwischen anders sein.
  if (prior.fingerprint !== current.fingerprint || !isDeepStrictEqual(prior.review.candidates, candidates))
    return { reason: 'feedback-changed' }
  if (choice.kind === 'mine') {
    const found = candidates.find((item) => item.own && item.number === choice.number)
    if (!found) return { reason: 'feedback-changed' }
    return { issue: { number: found.number, url: found.url }, manual: true }
  }
  if (!canRelease) return { reason: 'feedback-wait' }
  if (!prior.review.timeUnknown && current.review.timeUnknown) return { reason: 'feedback-changed' }
  return { release: true }
}

function choose(
  answer: FeedbackChecked,
  unique: boolean,
  attemptedAt: number | undefined,
  previous: Selection | undefined,
  choice: FeedbackDecision | undefined
): Action | Selection {
  if ('reason' in answer && !('candidates' in answer)) return answer
  const match = 'value' in answer ? answer.value : null
  if (match && unique && attemptedAt !== undefined && !choice) return { issue: match, manual: false }
  const candidates: FeedbackCandidate[] =
    'candidates' in answer ? answer.candidates : match ? [{ ...match, own: true }] : []
  const time = permission(attemptedAt, answer.checkedAt, candidates.length === 0)
  const fingerprint = 'candidates' in answer ? answer.fingerprint : undefined
  const current = { fingerprint, review: { token: randomUUID(), candidates, ...time } }
  if (choice && previous) return confirm(choice, previous, current)
  if (candidates.length || time.timeUnknown) return current
  return time.canRelease ? { release: true } : { reason: 'feedback-wait' }
}

/** Beim Schließen oder bei einer neuen Suche wird auch eine noch ausstehende Bestätigung ungültig. */
export function createFeedbackReviews() {
  const pending = new Map<ConnectionId, Request>()
  function begin(window: ConnectionId, input: FeedbackLookup): ReviewRequest | Refusal {
    const previous = pending.get(window)
    const refusal = verify(previous, input)
    if (refusal) return refusal
    const request: Request = refOf(input)
    pending.set(window, request)
    const current = () => pending.get(window) === request
    function decide(answer: FeedbackChecked, unique: boolean, attemptedAt: number | undefined): Action {
      if (!current()) return { reason: 'expired' }
      const action = choose(answer, unique, attemptedAt, previous?.selection, input.decision)
      if (!('fingerprint' in action)) return action
      request.selection = action
      return { review: structuredClone(action.review) }
    }
    return { current, decide }
  }
  function remove(id: FeedbackDraft['id']) {
    for (const [window, request] of pending) if (request.id === id) pending.delete(window)
  }
  return { begin, remove, forget: (window: ConnectionId) => pending.delete(window), clear: () => pending.clear() }
}
