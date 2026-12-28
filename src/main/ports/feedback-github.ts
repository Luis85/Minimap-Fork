/** Der einzige externe Weg für Rückmeldungen. Der Aufrufer kann kein Ziel angeben (release/08). */
import type { FeedbackAccount, FeedbackIssue, FeedbackPost } from '../../shared/feedback'

export type FeedbackFailure =
  | 'gh-missing'
  | 'signed-out'
  | 'offline'
  | 'rate-limit'
  | 'forbidden'
  | 'unavailable'
  | 'account-changed'
  | 'ambiguous'

export type FeedbackReply<T> = { value: T } | { reason: FeedbackFailure }

/** Das Issue besteht auch dann, wenn GitHub nach einem späten Kontowechsel einen anderen Autor nennt. */
export type FeedbackCreated =
  | { value: FeedbackIssue; postedBy?: FeedbackAccount }
  | { reason: FeedbackFailure | 'unclear' }

export interface FeedbackGitHub {
  account(signal?: AbortSignal): Promise<FeedbackReply<FeedbackAccount>>
  /** Vor dem Schreiben das Konto erneut prüfen. Bei offenem Ausgang darf nur noch gesucht werden. */
  create(post: FeedbackPost, signal?: AbortSignal): Promise<FeedbackCreated>
  /** Nur eine vollständige Suche ohne Treffer liefert `null`. Ein Fehler erlaubt keine Wiederholung. */
  find(post: FeedbackPost, signal?: AbortSignal): Promise<FeedbackReply<FeedbackIssue | null>>
}
