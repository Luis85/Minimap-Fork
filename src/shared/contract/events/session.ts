/**
 * Ereignisse der Sessions (erweiterungen/14, session-ereignisse/01): Ursprung ist die eine Quelle
 * `main/sessions/session-events.ts`. Sie führt die Abfrage des Status (`activity.ts`, `kind: 'cli'`) und die
 * nativen Sessions (`kind: 'native'`) zusammen. `session.run-finished` kommt vorerst nur von nativen Sessions.
 */
import * as v from 'valibot'
import { sessionIdSchema } from '../../brands'
import { providerId } from '../../sessions/native-values'
import { coreEvent, environment } from './define'

/** Die Status einer laufenden Session; das Ende meldet `session.ended`. */
export const LIVE_STATUSES = ['needs-you', 'free', 'running'] as const

/** Wie ein Lauf einer nativen Session ausging (`lastRun.result.kind`), ohne Grund (session-ereignisse/03). */
const RUN_RESULTS = ['completed', 'interrupted', 'failed', 'unknown'] as const

/** Woher die Session kommt: aus `claude agents` (`cli`) oder aus dem Register der nativen Sessions (`native`). */
const SESSION_KINDS = ['cli', 'native'] as const

/** Was jedes `session.*` trägt: die Art der Session und, wo bekannt, ihren Anbieter (CLI immer `claude`). */
const origin = {
  sessionId: sessionIdSchema,
  kind: v.picklist(SESSION_KINDS),
  provider: v.optional(providerId)
}

export const sessionEvents = [
  coreEvent('session.status-changed', 'A session has a different status.', {
    ...origin,
    status: v.picklist(LIVE_STATUSES),
    environment: v.optional(environment),
    parent: v.optional(sessionIdSchema)
  }),
  coreEvent('session.run-finished', 'A run of a session finished.', {
    ...origin,
    environment: v.optional(environment),
    result: v.picklist(RUN_RESULTS)
  }),
  coreEvent('session.ended', 'A session no longer runs.', origin)
] as const
