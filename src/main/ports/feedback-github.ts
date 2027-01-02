/** Der einzige externe Weg für Rückmeldungen. Der Aufrufer kann kein Ziel angeben (release/08). */
import type { FeedbackAccount, FeedbackCandidate, FeedbackIssue, FeedbackPost } from '../../shared/feedback'

export type FeedbackFailure =
  | 'feedback-package-required'
  | 'gh-missing'
  | 'signed-out'
  | 'offline'
  | 'rate-limit'
  | 'forbidden'
  | 'unavailable'
  | 'account-changed'
  | 'feedback-send-clock'
  | 'feedback-check-clock'

export type FeedbackReply<T> = { value: T } | { reason: FeedbackFailure }

/** Der Prüfwert schützt die ausdrückliche Auswahl vor Änderungen und verlässt den Hauptprozess nicht. */
type Candidates = { candidates: Omit<FeedbackCandidate, 'assigned'>[]; fingerprint: string }
export type FeedbackSearch = Candidates | { reason: FeedbackFailure }
/** Nur die GitHub-Zeit der aktuellen Suche zählt für die Wartezeit. */
export type FeedbackChecked = (Candidates & { checkedAt?: number }) | { reason: FeedbackFailure }

/** Das Issue besteht auch dann, wenn GitHub nach einem späten Kontowechsel einen anderen Autor nennt. */
type FeedbackCreated = { value: FeedbackIssue; postedBy?: FeedbackAccount } | { reason: FeedbackFailure | 'unclear' }

export interface FeedbackGitHub {
  account(signal?: AbortSignal): Promise<FeedbackReply<FeedbackAccount>>
  /** Erst Konto und Zeit prüfen, dann synchron den Versuch festhalten. Nur bei Erfolg darf der POST starten. */
  create(post: FeedbackPost, record: (at: number) => boolean, signal?: AbortSignal): Promise<FeedbackCreated>
  /** Die Suche schlägt nur vor. Auch bei einer leeren Liste entscheidet der Mensch. */
  find(post: FeedbackPost, attemptedAt: number, signal?: AbortSignal): Promise<FeedbackChecked>
}
