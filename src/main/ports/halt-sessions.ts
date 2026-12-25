/** Was ein Halt von den Sessions eines Laufs braucht (workflows/84), auch am Ticket-Autopiloten (workflows/89); umgesetzt in `app/workflow-session-halt.ts`. */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { HoldReason } from '../../shared/workflows/journal'

/**
 * `taken-over`: Der Nutzer führt sie im Terminal weiter oder tippt gerade darin. `unsupported`: ein Chat, den Minimap
 * nicht anhalten und mit einem Auftrag wecken kann. Ohne Wert lässt es sich nicht sagen.
 */
export type SessionStanding = 'running' | 'ended' | 'taken-over' | 'unsupported' | undefined

export interface WakeRequest {
  environment: AbsolutePath
  runId: string
  sessionId: SessionId
  /** Ob der Halt den Lauf noch weckt; danach startet nichts mehr. */
  stillWanted: () => boolean
}

/**
 * `woken`: Sie arbeitet am Auftrag. `later`: Nichts ist gestartet, ein späterer Versuch ist sicher. Jeder andere Grund
 * braucht einen Menschen; nach `resume-uncertain` kann sie schon laufen, darum wird nichts wiederholt.
 */
export type WakeOutcome = 'woken' | 'later' | HoldReason

export interface HaltSessions {
  look(environment: AbsolutePath, session: SessionId): Promise<SessionStanding>
  /** Beendet nur die Session, nie eine Arbeitskopie. `ended` auch, wenn sie nicht mehr lief. */
  end(session: SessionId): Promise<'ended' | 'taken-over' | 'failed'>
  wake(request: WakeRequest): Promise<WakeOutcome>
}
