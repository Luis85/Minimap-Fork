/**
 * Die eine Quelle der Ereignisse `session.*` (session-ereignisse/01, ADR 0027 mit Nachtrag vom 18. Dezember 2026).
 * Nur hier gehen `session.status-changed` und `session.ended` an den Sink (`ORIGINS` in
 * `tests/lint/ereignisse-des-kerns.test.ts`). Die Abfrage von `claude agents` (`activity.ts`) gibt ihre Änderungen
 * über `cliChanged` hierher; die nativen Sessions kommen über eine eigene Methode dazu (session-ereignisse/02) und
 * nutzen dieselben Bausteine `status` und `ended`. So kommt dieselbe Session nie zweimal mit verschiedener Nutzlast.
 *
 * Die Nutzlast trägt nur Kennungen und Wörter aus geschlossenen Mengen: `kind`, `provider`, wo bekannt
 * `environment`, bei Subsessions `parent`.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import type { PayloadOf } from '../../shared/contract/events'
import { DEFAULT_PROVIDER_ID } from '../../shared/agent-provider'
import { providerId } from '../../shared/sessions/native-values'
import type { SessionChange } from '../../shared/sessions/session-changes'
import type { EventSink } from '../ports/event-sink'
import { environmentOfCwd, type EnvironmentFolders } from './session-list'

/** Der Anbieter jeder CLI-Session: `claude agents` listet nur Sessions von Claude Code. */
const CLI_PROVIDER = v.parse(providerId, DEFAULT_PROVIDER_ID)

export interface SessionEventSource {
  /**
   * Eine Änderung aus dem Vergleich zweier Abfragen (`sessionChanges`). `cwd` ist der Arbeitsordner der Session aus
   * der Abfrage, wenn bekannt; aus ihm folgt `environment`.
   */
  cliChanged(change: SessionChange, cwd: AbsolutePath | undefined): void
}

interface SessionEventSources {
  /** Der Sink; ohne ihn meldet die Quelle nichts. */
  sink: Pick<EventSink, 'publish'> | undefined
  /**
   * Die offenen Umgebungen mit ihren Worktrees. Zu welcher eine CLI-Session gehört, entscheidet dieselbe Regel wie in
   * der Liste der Sessions (`environmentOfCwd` in `session-list.ts`).
   */
  environments(): readonly EnvironmentFolders[]
}

export function createSessionEvents({ sink, environments }: SessionEventSources): SessionEventSource {
  // Ein Feld ohne Wert fehlt in der Nutzlast, statt `undefined` zu tragen: So steht es auch im Journal.
  function status(payload: PayloadOf<'session.status-changed'>): void {
    sink?.publish('session.status-changed', payload)
  }

  function ended(payload: PayloadOf<'session.ended'>): void {
    sink?.publish('session.ended', payload)
  }

  return {
    cliChanged(change, cwd) {
      const origin = { sessionId: change.sessionId, kind: 'cli', provider: CLI_PROVIDER } as const
      if (change.kind === 'ended') return ended(origin)
      const environment = cwd === undefined ? undefined : environmentOfCwd(cwd, environments())
      status({ ...origin, status: change.status, ...(environment !== undefined && { environment }) })
    }
  }
}
