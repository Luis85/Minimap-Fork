/**
 * Ereignisse der Sessions (erweiterungen/14, session-ereignisse/01): Ursprung ist die eine Quelle
 * `main/sessions/session-events.ts`. Sie führt die Abfrage des Status (`activity.ts`, `kind: 'cli'`) und die
 * nativen Sessions (`kind: 'native'`) zusammen. `session.run-finished` kommt vorerst nur von nativen Sessions.
 */
import * as v from 'valibot'
import { sessionIdSchema } from '../../brands'
import { providerId } from '../../sessions/native-values'
import { coreEvent, environment, forCallers } from './define'

/** Die Status einer laufenden Session; das Ende meldet `session.ended`. */
export const LIVE_STATUSES = ['needs-you', 'free', 'running'] as const

/** Wie ein Lauf einer nativen Session ausging (`lastRun.result.kind`), ohne Grund (session-ereignisse/03). */
const RUN_RESULTS = ['completed', 'interrupted', 'failed', 'unknown'] as const

export const evaluatedRunId = v.pipe(v.string(), v.uuid(), v.brand('EvaluatedRunId'))
const measurement = v.picklist(['known', 'unknown'])
const occurred = v.picklist(['yes', 'no'])

/** Woher die Session kommt: aus `claude agents` (`cli`) oder aus dem Register der nativen Sessions (`native`). */
const SESSION_KINDS = ['cli', 'native'] as const

/** Was die Status- und Abschlussmeldungen tragen: die Art der Session und, wo bekannt, ihren Anbieter (CLI immer `claude`). */
const origin = {
  sessionId: sessionIdSchema,
  kind: v.picklist(SESSION_KINDS),
  provider: v.optional(providerId)
}

export const sessionEvents = forCallers([
  coreEvent(
    'session.status-changed',
    'A session has a different status.',
    {
      ...origin,
      status: v.picklist(LIVE_STATUSES),
      environment: v.optional(environment),
      parent: v.optional(sessionIdSchema)
    },
    {
      sessionId: '5f0c8e2a-3b1d-4c7e-9a64-2d8f1b7e0c93',
      kind: 'native',
      provider: 'claude',
      status: 'needs-you',
      environment: '/projects/demo'
    }
  ),
  coreEvent(
    'session.run-finished',
    'A run of a session finished.',
    { ...origin, environment: v.optional(environment), result: v.picklist(RUN_RESULTS) },
    {
      sessionId: '5f0c8e2a-3b1d-4c7e-9a64-2d8f1b7e0c93',
      kind: 'native',
      provider: 'claude',
      environment: '/projects/demo',
      result: 'completed'
    }
  ),
  coreEvent(
    'session.run-evaluated',
    'A run was evaluated. Only conversation runs carry a session ID. Measurements indicate availability only.',
    {
      sessionId: v.optional(sessionIdSchema),
      environment,
      runId: evaluatedRunId,
      result: v.picklist(RUN_RESULTS),
      durationMs: measurement,
      inputTokens: measurement,
      outputTokens: measurement,
      costUSD: measurement,
      steered: occurred,
      resolved: occurred,
      // Frühere Journale kennen nur steered und resolved. Fehlende Angaben bleiben unbekannt.
      redacted: v.optional(occurred),
      tightened: v.optional(occurred),
      answered: v.optional(occurred),
      queued: v.optional(occurred),
      stopSuggested: v.optional(occurred),
      stepLimit: occurred,
      timeLimit: occurred,
      costLimit: occurred
    },
    {
      sessionId: '5f0c8e2a-3b1d-4c7e-9a64-2d8f1b7e0c93',
      environment: '/projects/demo',
      runId: '1c2a0792-e2ae-4ad3-af94-652d0a6ae950',
      result: 'failed',
      durationMs: 'known',
      inputTokens: 'known',
      outputTokens: 'known',
      costUSD: 'unknown',
      steered: 'yes',
      resolved: 'no',
      redacted: 'yes',
      tightened: 'no',
      answered: 'no',
      queued: 'yes',
      stopSuggested: 'no',
      stepLimit: 'yes',
      timeLimit: 'no',
      costLimit: 'no'
    }
  ),
  coreEvent('session.ended', 'A session no longer runs.', origin, {
    sessionId: '5f0c8e2a-3b1d-4c7e-9a64-2d8f1b7e0c93',
    kind: 'cli',
    provider: 'claude'
  })
])
