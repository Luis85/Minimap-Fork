/** Ob die Antwort eines Geräts in einem Chat jetzt nichts auslösen darf, und warum (remote-control/432). */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { AnswerHold } from '../../shared/interactions/answer-hold'
import type { NativeSessions } from '../sessions'
import type { remoteSessions, RemoteTarget } from './visible-sessions'

interface HoldParts {
  sessions: Pick<NativeSessions, 'overview'>
  remote: Pick<ReturnType<typeof remoteSessions>, 'allowedLocation'>
  /** Der Autopilot arbeitet an seinem Pull Request. */
  isHeld: (target: RemoteTarget) => Promise<boolean>
  current: () => boolean
}

export const holdsAnswer =
  ({ sessions, remote, isHeld, current }: HoldParts) =>
  async (root: AbsolutePath, id: SessionId): Promise<AnswerHold | undefined> => {
    const session = sessions.overview.list(root).sessions.find((one) => one.id === id)
    if (!session || !current()) return 'paused'
    const target: RemoteTarget = { environment: { path: root, name: '' }, open: true, session }
    if (!(await remote.allowedLocation(target))) return 'right'
    return (await isHeld(target)) ? 'handed' : undefined
  }
