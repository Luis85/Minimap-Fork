/**
 * Ereignisse des Zugriffs der Agenten-API (agenten-zugriff/07, Q9): Ursprung ist das Register
 * `main/agent-api/access-register.ts`. Die Nutzlast nennt den Halter nur über seine Kennung (`agent` oder
 * `client`), nie den Namen, den der Nutzer einem Client gibt.
 */
import * as v from 'valibot'
import { ACCESS_DURATIONS, ACCESS_ENDINGS, GRANT_LEVELS } from '../../agent-api/access'
import { agentIdSchema, clientIdSchema } from '../../agent-api/caller'
import { coreEvent, environment } from './define'

/** Wer hält: genau eines von `agent` und `client` steht da. */
const holder = {
  holder: v.picklist(['agent', 'client']),
  agent: v.optional(agentIdSchema),
  client: v.optional(clientIdSchema)
}
const level = v.picklist(GRANT_LEVELS)

export const accessEvents = [
  coreEvent('access.requested', 'A caller of the agent API asked for an access level it does not hold yet.', {
    environment,
    ...holder,
    level
  }),
  coreEvent('access.granted', 'The user granted a caller of the agent API an access level for a period.', {
    environment,
    ...holder,
    level,
    duration: v.picklist(ACCESS_DURATIONS)
  }),
  coreEvent(
    'access.ended',
    'An access of the agent API ended: its period ran out, the user revoked it, or the user declined the request.',
    {
      environment,
      ...holder,
      level,
      ending: v.picklist(ACCESS_ENDINGS)
    }
  )
] as const
