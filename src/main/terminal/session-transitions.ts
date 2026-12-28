/** Fortsetzen und Beenden teilen die Schreiberprüfung mit dem Anhängen. */
import type { SessionId } from '../../shared/brands'
import { failureOf, type Failure } from '../../shared/failure'
import { messages } from '../../shared/i18n/current'
import type { ResumeSessionResult, StopSessionResult } from '../../shared/session'
import type { AccessEffect, AccessEvent } from '../../shared/sessions/session-access'
import type { AttachId } from '../ports/claude-cli'
import type { WindowConnection } from '../ports/connection'
import type { ScopeOf } from '../page/connection-scope'
import type { DirectCommand, createDirectCommands } from './direct-commands'
/** Ein Fortsetzen, bis sein Ergebnis da ist. */
export interface ResumeRun {
  result: Promise<ResumeSessionResult>
  run(): void
  cancel(): void
}

interface Parts {
  resumes: Map<number, ResumeRun>
  stops: Map<string, Promise<StopSessionResult>>
  scopeOf: ScopeOf
  mayEnter(id: SessionId): boolean
  dispatch(event: AccessEvent): readonly AccessEffect[]
  endWithWindow(owner: WindowConnection, scope: ReturnType<ScopeOf>): void
  directCommands: ReturnType<typeof createDirectCommands>
  detachIncomplete(): Failure
  nextId(): number
}
export function sessionTransitions({
  resumes,
  stops,
  scopeOf,
  mayEnter,
  dispatch,
  endWithWindow,
  directCommands,
  detachIncomplete,
  nextId
}: Parts) {
  /** Setzt die Session erst fort, wenn der bisherige Schreiber nachweislich endete. */
  function beginResume(
    sessionId: SessionId,
    owner: WindowConnection,
    run: () => Promise<
      { attachId?: AttachId | undefined; directCommand?: DirectCommand | undefined } | { failure: Failure }
    >
  ): Promise<ResumeSessionResult> {
    const failBusy = (): ResumeSessionResult => ({ outcome: 'failed', failure: detachIncomplete() })
    const scope = scopeOf(owner)
    if (!scope.alive) return Promise.resolve(failBusy())
    if (!mayEnter(sessionId)) return Promise.resolve({ outcome: 'elsewhere' })
    const id = nextId()
    let resolve!: (value: ResumeSessionResult | Promise<ResumeSessionResult>) => void
    const result = new Promise<ResumeSessionResult>((complete) => (resolve = complete))
    const finish = (outcome: ResumeSessionResult, attachId?: AttachId, directCommand?: DirectCommand): void => {
      resumes.delete(id)
      const keep = outcome.outcome === 'resumed' && !owner.isClosed()
      if (keep && directCommand) directCommands.set(sessionId, owner.id, directCommand)
      dispatch({
        type: 'resume-done',
        resume: id,
        sessionId,
        keep,
        ...(attachId && { attachId }),
        ...(directCommand && { direct: true as const })
      })
      resolve(outcome)
    }
    resumes.set(id, {
      result,
      run: () =>
        void run().then(
          (reply) =>
            'failure' in reply
              ? finish({ outcome: 'failed', failure: reply.failure })
              : finish({ outcome: 'resumed' }, reply.attachId, reply.directCommand),
          (error: unknown) => finish({ outcome: 'failed', failure: failureOf(error) })
        ),
      cancel: () => finish(failBusy())
    })
    const effects = dispatch({ type: 'resume-begin', resume: id, sessionId, owner: owner.id })
    const refused = effects.find((effect) => effect.kind === 'resume-refused' || effect.kind === 'resume-joined')
    if (refused) {
      resumes.delete(id)
      if (refused.kind === 'resume-joined') resolve(resumes.get(refused.resume)!.result)
      else
        resolve(
          refused.reason === 'busy' ? failBusy() : { outcome: refused.reason === 'attached' ? 'resumed' : 'elsewhere' }
        )
    } else endWithWindow(owner, scope)
    return result
  }

  /**
   * Beendet die Session mit `run`. Der Eintrag entsteht ohne Warten: So kommt
   * kein Anhängen dazwischen. Läuft schon ein Beenden, gilt dessen Ergebnis.
   */
  function stopSession(sessionId: SessionId, run: () => Promise<StopSessionResult>): Promise<StopSessionResult> {
    if (!mayEnter(sessionId)) return Promise.resolve({ ok: false, failure: detachIncomplete() })
    const effects = dispatch({ type: 'stop-begin', sessionId })
    if (effects.some((effect) => effect.kind === 'stop-joined')) return stops.get(sessionId)!
    if (effects.some((effect) => effect.kind === 'stop-refused'))
      return Promise.resolve({ ok: false, failure: { kind: 'busy', message: messages().failures.rename.changing } })
    const done = (stopped: boolean): void => {
      stops.delete(sessionId)
      dispatch({ type: 'stop-done', sessionId, ...(stopped && { stopped: true }) })
    }
    const result = Promise.resolve()
      .then(run)
      .then(
        (result) => {
          done(result.ok)
          return result
        },
        (error: unknown) => {
          done(false)
          throw error
        }
      )
    stops.set(sessionId, result)
    return result
  }

  return { beginResume, stopSession }
}
