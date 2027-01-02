/** Eine Suche zeigt nur Links. Erst die Wahl im selben Fenster und eine erneute Suche ändern den Entwurf. */
import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import type { ConnectionId } from '../../shared/brands'
import {
  refOf,
  validFeedbackTime,
  type FeedbackCandidate,
  type FeedbackDecision,
  type FeedbackIssue,
  type FeedbackRef,
  type FeedbackReview
} from '../../shared/feedback'
import type { FeedbackChecked } from '../ports/feedback-github'

export type FeedbackLookup = FeedbackRef & { decision?: FeedbackDecision }
type Found = Exclude<FeedbackChecked, { reason: string }>
type Selection = { review: FeedbackReview; fingerprint: string }
type Request = FeedbackRef & { selection?: Selection }
type Refusal = { reason: 'feedback-check-clock' | 'feedback-wait' | 'feedback-changed' | 'expired' }
type Action = Refusal | { issue: FeedbackIssue } | { release: true } | { review: FeedbackReview }
export type ReviewRequest = {
  current: () => boolean
  decide: (answer: Found, assigned: ReadonlySet<number>, attemptedAt: number) => Action
}

function offer(answer: Found, assigned: ReadonlySet<number>, attemptedAt: number): Selection {
  const { checkedAt, candidates, fingerprint } = answer
  const timeUnknown = checkedAt === undefined || !validFeedbackTime(checkedAt) || checkedAt < attemptedAt
  // Date liefert nur Sekunden. Bei genau zehn Minuten kann noch ein Sekundenbruchteil fehlen.
  const canRelease = !timeUnknown && checkedAt - attemptedAt > 600_000
  return {
    fingerprint,
    review: {
      token: randomUUID(),
      candidates: candidates.map((hit) => ({ ...hit, assigned: assigned.has(hit.number) })),
      canRelease,
      timeUnknown
    }
  }
}

function refusalToRelease(review: FeedbackReview): Refusal | undefined {
  if (review.timeUnknown) return { reason: 'feedback-check-clock' }
  return review.canRelease ? undefined : { reason: 'feedback-wait' }
}

function eligible(item: FeedbackCandidate, number: number) {
  return item.number === number && item.own && !item.assigned
}

function verify(request: Request | undefined, input: FeedbackLookup): Refusal | undefined {
  const { id, revision, decision } = input
  if (!decision) return
  if (request?.id !== id || request.revision !== revision) return { reason: 'expired' }
  const offered = request.selection?.review
  if (!offered || offered.token !== decision.token) return { reason: 'expired' }
  if (decision.kind === 'none') return refusalToRelease(offered)
  if (!offered.candidates.some((item) => eligible(item, decision.number))) return { reason: 'expired' }
  return
}

function confirm(choice: FeedbackDecision, prior: Selection, current: Selection): Action | undefined {
  const { candidates } = current.review
  // Auch bei unveränderten Links können der Text und damit die Zuordnung inzwischen anders sein.
  if (prior.fingerprint !== current.fingerprint || !isDeepStrictEqual(prior.review.candidates, candidates)) {
    // „Keine davon“ bezog sich auf die alte Auswahl. Die neue zuerst vollständig zeigen.
    if (choice.kind === 'none') return
    return { reason: 'feedback-changed' }
  }
  if (choice.kind === 'none') return refusalToRelease(current.review) ?? { release: true }
  const found = candidates.find((item) => eligible(item, choice.number))
  if (!found) return { reason: 'feedback-changed' }
  return { issue: { number: found.number, url: found.url } }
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
    function decide(answer: Found, assigned: ReadonlySet<number>, attemptedAt: number): Action {
      if (!current()) return { reason: 'expired' }
      const result = offer(answer, assigned, attemptedAt)
      if (input.decision && previous?.selection) {
        const action = confirm(input.decision, previous.selection, result)
        if (action) return action
      }
      request.selection = result
      return { review: structuredClone(result.review) }
    }
    return { current, decide }
  }
  function remove(id: string) {
    for (const [window, request] of pending) if (request.id === id) pending.delete(window)
  }
  return { begin, remove, forget: (window: ConnectionId) => pending.delete(window), clear: () => pending.clear() }
}
