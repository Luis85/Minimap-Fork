/** Ein Turn hat eine eigene Kennung, auch wenn der Anbieter einen bestehenden Dialog fortsetzt. */
import type { BeginTurn } from '../ports/harness-turn'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { SessionEndReason, SessionRecord } from '../../shared/sessions/session-record'
import type { SessionService } from './session-service'

export function singleRun(
  book: SessionService | undefined,
  source: NonNullable<SessionRecord['origin']['singleTurn']>,
  provider: string,
  cwd: AbsolutePath,
  handle?: SessionId,
  environment = cwd,
  agent?: string
): ((reason: SessionEndReason) => void) | { reason: 'storage' | 'busy' } {
  if (!book) return () => {}
  return book.commands.run({
    ...(handle && { handle }),
    kind: 'native',
    holder: 'core',
    place: { environment, cwd, ...(source === 'autopilot' && environment !== cwd && { worktree: cwd }) },
    provider,
    origin: { automatic: true, singleTurn: source, ...(agent && { agent }) }
  })
}

export function beginTurn(book: SessionService | undefined): BeginTurn {
  return (source, provider, cwd, environment, turn) => {
    const run = turn?.ephemeral ? turn : undefined
    return singleRun(book, source, provider, cwd, run?.session.id, environment, run?.agentId)
  }
}
