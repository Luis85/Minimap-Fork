/** Ob die Session eines Workflowschritts noch arbeitet (workflows/73), aus denselben Listen wie beim Autopilot. */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { sessionByAnyId } from '../../shared/session'
import type { SessionActivity } from '../workflows'
import { autopilotSessions } from './autopilot-parts'

type Lists = Parameters<typeof autopilotSessions>

/**
 * Wartet sie auf eine Erlaubnis, arbeitet sie noch. Ein Chat ohne Stand ist beendet, sein Ergebnis nur nicht bekannt.
 * Ohne Wert: Die Liste ist nicht lesbar, oder die Session steht nicht darin.
 */
export function sessionActivity(terminal: Lists[0], native: Lists[1]) {
  const { sessionsOf } = autopilotSessions(terminal, native)
  return async (environment: AbsolutePath, id: SessionId): Promise<SessionActivity> => {
    const session = sessionByAnyId((await sessionsOf(environment)) ?? [], id)
    if (!session) return undefined
    if (session.status === 'running' || session.status === 'needs-you') return 'working'
    return session.status || session.kind === 'native' ? 'resting' : undefined
  }
}
