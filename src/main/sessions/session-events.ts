/**
 * Die eine Quelle der Ereignisse `session.*` (session-ereignisse/01, ADR 0027 mit Nachtrag vom 18. Dezember 2026).
 * Nur hier gehen die Ereignisse der Sessions an den Sink (`ORIGINS` in
 * `tests/lint/ereignisse-des-kerns.test.ts`). Die Abfrage von `claude agents` (`activity.ts`) gibt ihre Änderungen
 * über `cliChanged` hierher; jede native Session meldet über ihre Beobachtung `watchNative` (session-ereignisse/02)
 * mit denselben Bausteinen `status` und `ended`. So kommt dieselbe Session nie zweimal mit verschiedener Nutzlast:
 * Kennungen aus dem Register der nativen Sessions übergeht die CLI-Seite (`cliIgnores`, Q11).
 *
 * `session.run-finished` (session-ereignisse/03) kommt nur von der nativen Seite: Die CLI kennt kein Ergebnis eines
 * Laufs. Den Grund eines Fehlschlags trägt es nicht; er bleibt im Stand der Session.
 *
 * Die Nutzlast trägt nur Kennungen und Wörter aus geschlossenen Mengen: `kind`, `provider`, wo bekannt
 * `environment`, bei Subsessions `parent`.
 */
import { nativeEvaluation, type Observations } from './native-evaluation'
import * as v from 'valibot'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { PayloadOf } from '../../shared/contract/events'
import { DEFAULT_PROVIDER_ID } from '../../shared/agent-provider'
import type { Evaluation } from '../../shared/harness/evaluation'
import type { SessionRecord } from '../../shared/sessions/session-record'
import { evaluatedRunId } from '../../shared/contract/events/session'
import { providerId } from '../../shared/sessions/native-values'
import { nativeStatus } from '../../shared/sessions/native-session'
import type { SessionChange } from '../../shared/sessions/session-changes'
import type { SessionStatus } from '../../shared/session'
import type { EventSink } from '../ports/event-sink'
import { environmentOfCwd, type EnvironmentFolders } from './session-list'
import type { SessionRegister } from './session-register'
import type { ReviewMeasurement } from '../ports/native-agent-provider'
import type { NativeEntry } from './native-store'

const known = (value: number | null): 'known' | 'unknown' => (value == null ? 'unknown' : 'known')

/** E356: Der Katalog nennt die Verfügbarkeit, die genauen Messwerte bleiben im Journal der Session. */
export function publishEvaluation(
  sink: EventSink,
  session: Pick<SessionRecord, 'id' | 'place' | 'origin'>,
  item: Evaluation
): void {
  const run = v.safeParse(evaluatedRunId, item.runId)
  if (!run.success || (session.origin.singleTurn && item.runId !== session.id)) return
  sink.publish('session.run-evaluated', {
    ...(!session.origin.singleTurn && { sessionId: session.id }),
    environment: session.place.environment,
    runId: run.output,
    result: item.result,
    durationMs: known(item.durationMs),
    inputTokens: known(item.inputTokens),
    outputTokens: known(item.outputTokens),
    costUSD: known(item.costUSD),
    steered: item.interventions.includes('steered') ? 'yes' : 'no',
    resolved: item.interventions.includes('resolved') ? 'yes' : 'no',
    redacted: item.interventions.includes('redacted') ? 'yes' : 'no',
    tightened: item.interventions.includes('tightened') ? 'yes' : 'no',
    answered: item.interventions.includes('answered') ? 'yes' : 'no',
    queued: item.interventions.includes('queued') ? 'yes' : 'no',
    stopSuggested: item.interventions.includes('stop-suggested') ? 'yes' : 'no',
    stepLimit: item.limits.includes('steps') ? 'yes' : 'no',
    timeLimit: item.limits.includes('time') ? 'yes' : 'no',
    costLimit: item.limits.includes('cost') ? 'yes' : 'no'
  })
}

/** Der Anbieter jeder CLI-Session: `claude agents` listet nur Sessions von Claude Code. */
const CLI_PROVIDER = v.parse(providerId, DEFAULT_PROVIDER_ID)

export interface SessionEventSource {
  /**
   * Eine Änderung aus dem Vergleich zweier Abfragen (`sessionChanges`). `cwd` ist der Arbeitsordner der Session aus
   * der Abfrage, wenn bekannt; aus ihm folgt `environment`.
   */
  cliChanged(change: SessionChange, cwd: AbsolutePath | undefined): void
  /**
   * Beobachtet eine native Session. Ihr Stand beim Aufruf ist der Ausgangspunkt und meldet nichts: Das Laden des
   * Registers meldet nichts. Fortsetzen (erneutes Anhängen) meldet den neuen Status, wenn er ein anderer ist: eine
   * beendete Session `free`, eine freie nichts. Mit
   * `from: 'announce'` (eine neu geöffnete Session) meldet sie bis `announce` gar nichts: Scheitert ihr Speichern, schließt
   * `open` sie wieder, ohne dass je ein Ereignis zu ihr kam.
   */
  watchNative(entry: NativeOrigin, from?: 'now' | 'announce'): NativeWatch
}

/** Was die Quelle von einer nativen Session liest; der Stand wird bei jedem Wechsel neu gelesen. */
type NativeOrigin = Pick<NativeEntry, 'conversation' | 'environment' | 'parentLink'> &
  Partial<Pick<NativeEntry, 'cwd' | 'title' | 'lastActivity'>>

interface NativeWatch {
  measured?(runId: string, value: ReviewMeasurement): void
  /**
   * Der Stand hat sich geändert (`advance` oder `refresh`): meldet einen neu abgeschlossenen Lauf und danach, wenn
   * `nativeStatus` jetzt ein anderer ist, den Status.
   */
  changed(observed?: Observations): void
  /** Eine neu geöffnete Session meldet ihren ersten Status, auch ohne Wechsel. */
  announce(): void
}

interface SessionEventSources {
  sessionRegister?: SessionRegister | undefined
  /** Der Sink; ohne ihn meldet die Quelle nichts. */
  sink: Pick<EventSink, 'publish'> | undefined
  /**
   * Die offenen Umgebungen mit ihren Worktrees. Zu welcher eine CLI-Session gehört, entscheidet dieselbe Regel wie in
   * der Liste der Sessions (`environmentOfCwd` in `session-list.ts`).
   */
  environments(): readonly EnvironmentFolders[]
  /** Die Kennungen im Register der nativen Sessions (`claudeIds`); für sie zählt nur die native Seite (Q11). */
  cliIgnores?: (() => readonly SessionId[]) | undefined
}

export function createSessionEvents({
  sink,
  environments,
  cliIgnores,
  sessionRegister
}: SessionEventSources): SessionEventSource {
  // Je Ereignis ein Ausgang zum Sink. Ein optionales Feld ohne Wert lassen die Aufrufer aus (`...(x !== undefined &&
  // { x })`), statt `undefined` mitzugeben: So steht es auch im Journal.
  function status(payload: PayloadOf<'session.status-changed'>): void {
    sink?.publish('session.status-changed', payload)
  }

  function ended(payload: PayloadOf<'session.ended'>): void {
    sink?.publish('session.ended', payload)
  }

  function finished(payload: PayloadOf<'session.run-finished'>): void {
    sink?.publish('session.run-finished', payload)
  }

  function watchNative(entry: NativeOrigin, from: 'now' | 'announce' = 'now'): NativeWatch {
    const current = () => entry.conversation.snapshot
    let last: SessionStatus = nativeStatus(current())
    let run = current().lastRun?.runId
    let silent = from === 'announce'
    // Nur vollständige Zählerpaare passen ins gespeicherte usage-Ereignis. Teilwerte gehören
    // ausschließlich zum aktuellen Lauf und gehen unmittelbar in dessen Auswertung ein.
    let measurement: ReviewMeasurement | undefined
    function record(status: SessionStatus) {
      const snapshot = current()
      const row = sessionRegister?.start({
        handle: snapshot.sessionId,
        provider: snapshot.providerId,
        account: snapshot.accountId,
        kind: 'native',
        holder: 'core',
        place: { environment: entry.environment, cwd: entry.cwd ?? entry.environment },
        origin: { source: 'app', ...(entry.parentLink && { parent: entry.parentLink.sessionId }) },
        title: entry.title,
        createdAt: entry.lastActivity
      })
      if (!row) return
      // Nur ein vollständig gespeicherter, freier Turn bestätigt das Ende eines alten Laufs.
      if (row.lifecycle === 'unclear' && !(from === 'now' && status === 'free' && snapshot.phase === 'free')) return
      if (status === 'ended' && snapshot.lastRun?.result.kind === 'unknown' && row.writer)
        sessionRegister?.change(row.id, { lifecycle: 'unclear', activity: 'unknown', reason: 'connection-lost' })
      else if (status === 'ended') sessionRegister?.finish(row.id, 'closed')
      else {
        sessionRegister?.change(row.id, { lifecycle: 'live', reason: undefined })
        sessionRegister?.activity(row.id, status)
      }
    }
    if (!silent) record(last)
    // Zwei gleiche Werte nacheinander melden nichts; `interrupting` und `reconnecting` zählen wie in `nativeStatus`.
    function report(always: boolean, observed?: Observations) {
      const state = current()
      const now = nativeStatus(state)
      const origin = { sessionId: state.sessionId, kind: 'native', provider: state.providerId } as const
      // Ein neuer `lastRun` heißt: ein Lauf ging zu Ende. Das kommt vor dem Status, den er hinterlässt (03).
      const { lastRun } = state
      if (lastRun && lastRun.runId !== run) {
        const event = entry.conversation.history.at(-1)?.events.at(-1)
        const result = event && nativeEvaluation(entry, event, measurement, observed)
        measurement = undefined
        const row = sessionRegister?.get(state.sessionId)
        if (row && result?.runId === lastRun.runId) sessionRegister?.evaluate(row.id, result)
        finished({ ...origin, environment: entry.environment, result: lastRun.result.kind })
      }
      run = lastRun?.runId
      if (now === last && !always) return
      record(now)
      last = now
      if (now === 'ended') return ended(origin)
      const parent = entry.parentLink?.sessionId
      status({ ...origin, status: now, environment: entry.environment, ...(parent !== undefined && { parent }) })
    }
    return {
      measured(runId, value) {
        const state = current()
        if (state.phase === 'active' && state.runId === runId) measurement = value
      },
      changed: (observed) => silent || report(false, observed),
      announce() {
        silent = false
        report(true)
      }
    }
  }

  return {
    watchNative,
    cliChanged(change, cwd) {
      if (cliIgnores?.().includes(change.sessionId)) return
      const origin = { sessionId: change.sessionId, kind: 'cli', provider: CLI_PROVIDER } as const
      if (change.kind === 'ended') {
        const row = sessionRegister?.get(change.sessionId)
        if (row?.backend.handles.at(-1) === change.sessionId && row.holder === 'external')
          sessionRegister?.finish(row.id, 'exited')
        return ended(origin)
      }
      const environment = cwd === undefined ? undefined : environmentOfCwd(cwd, environments())
      if (environment && cwd)
        sessionRegister?.project(environment, {
          id: change.sessionId,
          cwd,
          status: change.status,
          lastActivity: Date.now(),
          archived: false
        })
      status({ ...origin, status: change.status, ...(environment !== undefined && { environment }) })
    }
  }
}
