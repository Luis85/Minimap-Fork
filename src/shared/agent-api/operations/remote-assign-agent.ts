/** Ein gekoppeltes Gerät hängt Sessions an einen Agenten oder löst sie (remote-control/535). */
import * as v from 'valibot'
import type { AssignRefusal } from '../../remote/agent-sessions'
import { deviceInputs } from '../device-inputs'
import { defineOperation, type OwnReasonClass } from '../define-operation'

export const remoteAssignAgent = defineOperation({
  id: 'remote.assign-agent',
  useCase: 'remote-assign-agent',
  callers: 'device',
  needsApp: true,
  access: 'control',
  effect: 'write',
  input: deviceInputs['remote.assign-agent'],
  output: v.strictObject({}),
  reasons: {
    ...{ gone: 'absent', 'no-agent': 'absent' },
    taken: 'conflict',
    ...{ closed: 'other', failed: 'other' }
  } as const satisfies Record<AssignRefusal, OwnReasonClass>,
  description:
    'Say which agent of the project the given sessions belong to, or without "agent" that they belong to none, from a ' +
    'paired device that may approve. Only this note on the computer changes: no session starts, stops or receives ' +
    'anything. All sessions change or none. gone: one of them does not exist. closed: its project is not open. ' +
    'no-agent: the project has no such agent. taken: one belongs to another agent already. failed: nothing is saved.'
})
