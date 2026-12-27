/** Ein Turn hat eine eigene Kennung, auch wenn der Anbieter einen bestehenden Dialog fortsetzt. */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { SessionEndReason, SessionRecord } from '../../shared/sessions/session-record'
import type { SessionRegister } from './session-register'

export function singleRun(
  book: SessionRegister | undefined,
  source: NonNullable<SessionRecord['origin']['singleTurn']>,
  provider: string,
  cwd: AbsolutePath,
  handle?: SessionId,
  environment = cwd
): (reason: SessionEndReason) => void {
  const row = book?.start({
    ...(handle && { handle }),
    kind: 'native',
    holder: 'core',
    place: { environment, cwd, ...(source === 'autopilot' && environment !== cwd && { worktree: cwd }) },
    provider,
    origin: { automatic: true, singleTurn: source }
  })
  if (row) book?.change(row.id, { lifecycle: 'live', activity: 'running' })
  return (reason) => {
    if (row) book?.finish(row.id, reason)
  }
}
