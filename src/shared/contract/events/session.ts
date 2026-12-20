/** Ereignisse der Sessions (erweiterungen/14): Ursprung ist die Abfrage des Status (`main/sessions/activity.ts`). */
import * as v from 'valibot'
import { sessionIdSchema } from '../../brands'
import { coreEvent } from './define'

/** Die Status einer laufenden Session; das Ende meldet `session.ended`. */
export const LIVE_STATUSES = ['needs-you', 'free', 'running'] as const

export const sessionEvents = [
  coreEvent(
    'session.status-changed',
    'A running session has a different status.',
    {
      sessionId: sessionIdSchema,
      status: v.picklist(LIVE_STATUSES)
    },
    { sessionId: '5f0c8e2a-3b1d-4c7e-9a64-2d8f1b7e0c93', status: 'needs-you' }
  ),
  coreEvent(
    'session.ended',
    'A session no longer runs: Claude Code no longer lists it.',
    {
      sessionId: sessionIdSchema
    },
    { sessionId: '5f0c8e2a-3b1d-4c7e-9a64-2d8f1b7e0c93' }
  )
] as const
