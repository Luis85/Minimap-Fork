/** Ein gekoppeltes Gerät verknüpft Tickets mit einem Pull Request oder löst sie (remote-control/530). */
import * as v from 'valibot'
import type { PullTicketsRefusal } from '../../remote/pull-tickets'
import { deviceInputs } from '../device-inputs'
import { defineOperation, type OwnReasonClass } from '../define-operation'

export const remoteLinkPullTickets = defineOperation({
  id: 'remote.link-pull-tickets',
  useCase: 'remote-link-pull-tickets',
  callers: 'device',
  needsApp: true,
  access: 'control',
  effect: 'write',
  input: deviceInputs['remote.link-pull-tickets'],
  output: v.strictObject({ total: v.number() }),
  reasons: {
    ...{ gone: 'absent', 'no-ticket': 'absent', 'no-record': 'absent' },
    'in-use': 'conflict',
    ...{ 'pull-closed': 'other', damaged: 'other', failed: 'other' }
  } as const satisfies Record<PullTicketsRefusal, OwnReasonClass>,
  description:
    'Link tickets to one open pull request or unlink them, from a paired device that may approve. Only the pull request ' +
    'record on this computer changes; no ticket does, and nothing is sent to the platform. If one ticket does not work, ' +
    'nothing changes. gone: there is no such pull request. no-ticket: one of the tickets does not exist. no-record: the ' +
    'pull request has no record on this computer. pull-closed: it is merged or closed. damaged: its record is unreadable ' +
    'or differs between folders. in-use: something else is writing. failed: nothing is confirmed; try again.'
})
