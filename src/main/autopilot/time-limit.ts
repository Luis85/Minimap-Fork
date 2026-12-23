/**
 * Die Zeitgrenze der Läufe (laufgrenzen/05): stoppt innerhalb der Lesung einen
 * Lauf auf *läuft*, der länger als die eingestellte Zeit dauert, und schreibt
 * *an Grenze gestoppt* in den Verlauf, bevor der Wächter entscheidet; sonst sähe
 * er die beendete Session und schriebe *hängengeblieben*. Ein Lauf auf *braucht
 * dich* oder vor einer Entscheidung wartet schon mit einem Wort und bleibt. Wer
 * von außen mit `claude attach` zusieht, wird in v1 nicht erkannt. Die Regeln
 * stehen rein in `src/shared/autopilot/run-limit.ts`.
 */
import { limitAt, limitMinutes, sameRun, type StopFailure } from '../../shared/autopilot/run-limit'
import { limitStopped, observedRuns, type AutopilotRun } from '../../shared/autopilot/runs'
import { afterLimitStop } from '../../shared/autopilot/watch'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { failureOf, type FailureKind } from '../../shared/failure'
import { sessionLookup } from '../../shared/workflow/board'
import type { guardStore } from './guard-store'
import type { Look } from './start-selection'
import type { AutopilotDependencies } from './watcher-dependencies'

/** Ein Lauf über der Grenze mit der Session, die ihn gerade ausführt (nach `/bg` unter neuer ID). */
interface Overdue {
  run: AutopilotRun
  sessionId: SessionId
}

type Deps = Pick<AutopilotDependencies, 'runs' | 'stopSession' | 'noteLimit' | 'sessionsOf' | 'now' | 'log'>

export function timeLimit(deps: Deps, store: ReturnType<typeof guardStore>) {
  const { log, now, runs } = deps

  /** Die Läufe, die zu stoppen sind: erst der Stand dieser Lesung (Prüfung, Frage, Check rot), dann die Grenze. */
  function overdue(root: AbsolutePath, { workflow, snapshot, sessions, deciding = [], seenSince }: Look): Overdue[] {
    const config = store.config(root)
    const at = now()
    const failed = store.memory(root).stopFailures ?? []
    const find = sessionLookup(sessions)
    const seen = observedRuns(runs.runs(root), {
      workflow,
      tickets: snapshot.tickets,
      sessions,
      pending: [],
      stuck: [],
      deciding,
      seenSince,
      now: at
    })
    return seen.flatMap((run) => {
      if (run.end !== undefined || run.result !== 'running' || at < limitAt(run, config)) return []
      if (snapshot.unreadable.includes(run.ticket) || failed.some((one) => sameRun(one, run))) return []
      const session = run.sessionId === undefined ? undefined : find(run.sessionId)
      return session?.status === 'running' && !deciding.includes(session.id) ? [{ run, sessionId: session.id }] : []
    })
  }

  /** Vergisst gescheiterte Stopps, deren Lauf zu Ende ist. */
  function forgetEnded(root: AbsolutePath): void {
    const memory = store.memory(root)
    if (!memory.stopFailures) return
    const open = runs.runs(root).filter(({ end }) => end === undefined)
    const { stopFailures, ...rest } = memory
    const kept = stopFailures.filter((failure) => open.some((run) => sameRun(run, failure)))
    if (kept.length < stopFailures.length)
      store.saveMemory(root, { ...rest, ...(kept.length && { stopFailures: kept }) })
  }

  /** `stopped`, `ended` (sie lief nicht mehr) oder warum der Stopp scheiterte. */
  async function stop(
    root: AbsolutePath,
    sessionId: SessionId
  ): Promise<'stopped' | 'ended' | { reason: FailureKind }> {
    try {
      const result = await deps.stopSession(sessionId)
      if (!result.ok) return { reason: result.failure.kind }
      if (result.stopped) return 'stopped'
      // Nichts beendet, und sie arbeitet weiter: Dieser Weg erreicht sie nicht, etwa bei einem anderen Anbieter.
      const session = (await deps.sessionsOf(root, true))?.find(({ id }) => id === sessionId)
      return session?.status === 'running' ? { reason: 'path-unsupported' } : 'ended'
    } catch (error) {
      log.error('Autopilot stoppt an der Zeitgrenze', error)
      return { reason: failureOf(error).kind }
    }
  }

  /** Eine Zeile, die sich nicht schreiben lässt, ändert am Grenzstopp nichts. */
  async function note({ ticket, worktree }: AutopilotRun, minutes: number): Promise<void> {
    if (worktree === undefined) return
    const written = await deps.noteLimit(worktree, ticket, minutes).catch(() => false)
    if (!written) log.error(`Autopilot vermerkt den Grenzstopp in ${ticket}`, new Error('Ticket nicht geschrieben'))
  }

  async function enforce(root: AbsolutePath, { run, sessionId }: Overdue): Promise<void> {
    const minutes = limitMinutes(store.config(root))
    const outcome = await stop(root, sessionId)
    if (outcome === 'ended') return
    if (outcome !== 'stopped') {
      const failure: StopFailure = { ticket: run.ticket, start: run.start, reason: outcome.reason }
      const memory = store.memory(root)
      store.saveMemory(root, { ...memory, stopFailures: [...(memory.stopFailures ?? []), failure] })
      return
    }
    const at = now()
    runs.update(root, (current) => limitStopped(current, run, 'time', at))
    const memory = store.memory(root)
    const next = afterLimitStop(memory, runs.runs(root), at)
    if (next !== memory) store.saveMemory(root, next)
    await note(run, minutes)
  }

  /** Setzt die Grenze durch und gibt die Lesung zurück, nach einem Stopp mit frisch gelesenen Sessions. */
  return async function enforceLimit(root: AbsolutePath, found: Look | undefined): Promise<Look | undefined> {
    // Hält ein anderer Prozess die Sperre, stoppt nur er.
    if (!found || store.busy(root)) return found
    forgetEnded(root)
    const due = overdue(root, found)
    if (!due.length || !store.take(root)) return found
    await store
      .writing(root, async () => {
        for (const one of due) await enforce(root, one)
      })
      .finally(() => {
        if (!store.config(root).on) store.release(root)
      })
    // Scheitert das Lesen hier, gilt die Liste von vorher; die nächste Lesung holt es nach.
    const sessions = await deps.sessionsOf(root, true).catch(() => undefined)
    return { ...found, sessions: sessions ?? found.sessions }
  }
}
