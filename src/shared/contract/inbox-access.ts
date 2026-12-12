import { accessDecisionSchema, accessResultSchema } from '../agent-inbox/access'
import { none, request } from './define'

export const inboxAccess = {
  list: request('inbox-access.list', { in: none, out: accessResultSchema, reads: true }),
  decide: request('inbox-access.decide', { in: accessDecisionSchema, out: accessResultSchema })
}
