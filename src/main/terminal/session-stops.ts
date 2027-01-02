import type { SessionId } from '../../shared/brands'
import type { Failure } from '../../shared/failure'
import { messages } from '../../shared/i18n/current'
import type { StopSessionResult } from '../../shared/session'
import type { AccessEffect, AccessEvent } from '../../shared/sessions/session-access'

type Approval = () => boolean
type Run = (valid?: Approval) => Promise<StopSessionResult>

interface Pending {
  result: Promise<StopSessionResult>
  approvals: Approval[]
  withdrawn: boolean
}

/** Eine Reservierung je Session. Ein eigener Stopp im Fenster gilt auch nach Abbruch des App-Endes. */
export function sessionStops(
  mayEnter: (id: SessionId) => boolean,
  dispatch: (event: AccessEvent) => readonly AccessEffect[],
  incomplete: () => Failure
) {
  const stops = new Map<SessionId, Pending>()

  const queued = new Set<Promise<StopSessionResult>>()

  function join(current: Pending, sessionId: SessionId, run: Run, valid?: Approval): Promise<StopSessionResult> {
    // Ein anderer automatischer Weg muss nach Widerruf seine eigenen Schutzprüfungen durchlaufen.
    if (current.withdrawn || (!valid && current.approvals.length)) {
      const next = current.result.then((result) => (current.withdrawn ? stopSession(sessionId, run, valid) : result))
      queued.add(next)
      return next.finally(() => queued.delete(next))
    }
    if (valid) current.approvals.push(valid)
    return current.result
  }

  function stopSession(sessionId: SessionId, run: Run, valid?: Approval): Promise<StopSessionResult> {
    if (!mayEnter(sessionId)) return Promise.resolve({ ok: false, failure: incomplete() })
    const effects = dispatch({ type: 'stop-begin', sessionId })
    if (effects.some((effect) => effect.kind === 'stop-joined'))
      return join(stops.get(sessionId)!, sessionId, run, valid)
    if (effects.some((effect) => effect.kind === 'stop-refused'))
      return Promise.resolve({ ok: false, failure: { kind: 'busy', message: messages().failures.rename.changing } })
    const done = (stopped: boolean): void => {
      stops.delete(sessionId)
      dispatch({ type: 'stop-done', sessionId, ...(stopped && { stopped: true }) })
    }
    const allowed = () => {
      pending.withdrawn = !pending.approvals.some((approved) => approved())
      return !pending.withdrawn
    }
    const pending: Pending = {
      approvals: valid ? [valid] : [],
      withdrawn: false,
      result: Promise.resolve()
        .then(() => (valid ? run(allowed) : run()))
        .then(
          (result) => {
            done(result.ok && !pending.withdrawn)
            return result
          },
          (error: unknown) => {
            done(false)
            throw error
          }
        )
    }
    stops.set(sessionId, pending)
    return pending.result
  }

  async function stopsSucceeded(): Promise<boolean> {
    const active = [...stops.values()].map(({ result }) => result)
    const results = await Promise.allSettled([...active, ...queued])
    return results.every((result) => result.status === 'fulfilled' && result.value.ok)
  }

  return { stopSession, stopsSucceeded }
}
