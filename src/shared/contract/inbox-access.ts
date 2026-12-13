import { accessDecisionSchema, accessResultSchema } from '../agent-inbox/access'
import * as v from 'valibot'
import { setupCommand, setupResult, configurationResult } from '../agent-inbox/project-setup'
import { none, request } from './define'

export const inboxAccess = {
  setup: request('inbox-access.setup', { in: setupCommand, out: setupResult }),
  configuration: request('inbox-access.configuration', {
    in: v.strictObject({ verify: v.boolean() }),
    out: configurationResult
  }),
  list: request('inbox-access.list', { in: none, out: accessResultSchema, reads: true }),
  decide: request('inbox-access.decide', { in: accessDecisionSchema, out: accessResultSchema })
}
