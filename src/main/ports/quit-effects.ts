/** Was beim Beenden bereits geschah, falls ein Fenster seine Zustimmung zurücknimmt. */
import type { SessionId } from '../../shared/brands'

export type SessionOutcome = (id: SessionId, state: 'stopped' | 'failed') => void

export interface QuitEffects {
  session: SessionOutcome
  sandbox(state: 'moved' | 'failed'): void
  /** Meldet nur tatsächliche Teilwirkungen einer abgebrochenen Rückfrage. */
  notify(): void
}
