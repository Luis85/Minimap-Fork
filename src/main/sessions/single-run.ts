/** Ein Turn hat eine eigene Kennung, auch wenn der Anbieter einen bestehenden Dialog fortsetzt. */
import type { BeginTurn } from '../ports/harness-turn'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { SessionRecord } from '../../shared/sessions/session-record'
import type { SessionRegister } from './session-register'

type Completion = Parameters<ReturnType<BeginTurn>>
type Usage = Partial<NonNullable<Completion[1]>> & { costUSD?: number }

const results = {
  exited: 'completed',
  failed: 'failed',
  stopped: 'interrupted',
  closed: 'unknown',
  'connection-lost': 'unknown',
  'core-ended': 'unknown'
} as const

export function singleRun(
  book: SessionRegister | undefined,
  source: NonNullable<SessionRecord['origin']['singleTurn']>,
  provider: string,
  cwd: AbsolutePath,
  handle?: SessionId,
  environment = cwd
): (reason: Completion[0], usage?: Usage, reached?: Completion[2], interventions?: Completion[3]) => void {
  const row = book?.start({
    ...(handle && { handle }),
    kind: 'native',
    holder: 'core',
    place: { environment, cwd, ...(source === 'autopilot' && environment !== cwd && { worktree: cwd }) },
    provider,
    origin: { automatic: true, singleTurn: source }
  })
  if (row) book?.change(row.id, { lifecycle: 'live', activity: 'running' })
  return (reason, usage, reached, interventions = []) => {
    if (!row || !book) return
    const finished = book.finish(row.id, reason)
    if (!finished) return
    const elapsed = finished.updatedAt - row.createdAt
    book.evaluate(row.id, {
      runId: row.id,
      result: results[reason],
      durationMs: elapsed >= 0 ? elapsed : null,
      inputTokens: usage?.inputTokens ?? null,
      outputTokens: usage?.outputTokens ?? null,
      costUSD: usage?.costUSD ?? null,
      interventions,
      limits: reached ? [reached] : []
    })
  }
}
