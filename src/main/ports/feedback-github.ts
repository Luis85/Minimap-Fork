/** Der einzige externe Weg für Rückmeldungen. Der Aufrufer kann kein Ziel angeben (release/08). */
import type { FeedbackAccount, FeedbackCandidate, FeedbackIssue, FeedbackPost } from '../../shared/feedback'

export type FeedbackFailure =
  | 'gh-missing'
  | 'signed-out'
  | 'offline'
  | 'rate-limit'
  | 'forbidden'
  | 'unavailable'
  | 'account-changed'
  | 'feedback-send-clock'
  | 'feedback-check-clock'
  | 'ambiguous'

export type FeedbackReply<T> = { value: T } | { reason: FeedbackFailure }

/** Nur intern zum Vergleich zweier Suchen. Der Prüfwert verlässt den Hauptprozess nicht. */
type Candidates = { reason: 'ambiguous'; candidates: FeedbackCandidate[]; fingerprint: string }
export type FeedbackSearch = FeedbackReply<FeedbackIssue | null> | Candidates
/** Nur der Beginn der Suche zählt für die Wartezeit. Die nächste Suche darf nicht vor der letzten Seite beginnen. */
export type FeedbackChecked =
  | { reason: FeedbackFailure }
  | ((Candidates | { value: FeedbackIssue | null }) & { checkedAt?: number; checkedUntil?: number })

/** Das Issue besteht auch dann, wenn GitHub nach einem späten Kontowechsel einen anderen Autor nennt. */
type FeedbackCreated = { value: FeedbackIssue; postedBy?: FeedbackAccount } | { reason: FeedbackFailure | 'unclear' }

export interface FeedbackGitHub {
  account(signal?: AbortSignal): Promise<FeedbackReply<FeedbackAccount>>
  /** Erst Konto und Zeit prüfen, dann synchron den Versuch festhalten. Nur bei Erfolg darf der POST starten. */
  create(post: FeedbackPost, record: (at: number) => boolean, signal?: AbortSignal): Promise<FeedbackCreated>
  /** Nur eine vollständige Suche ohne Treffer liefert `null`. Ein Fehler erlaubt keine Wiederholung. */
  find(post: FeedbackPost, attemptedAt: number, signal?: AbortSignal): Promise<FeedbackChecked>
}
