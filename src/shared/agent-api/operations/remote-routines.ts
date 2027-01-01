import { routineReply } from '../../remote/routines'
import { deviceInputs } from '../device-inputs'
import { defineOperation } from '../define-operation'

export const remoteRoutines = defineOperation({
  id: 'remote.routines',
  useCase: 'remote-routines',
  callers: 'device',
  needsApp: true,
  access: 'control',
  effect: 'write',
  input: deviceInputs['remote.routines'],
  output: routineReply,
  reasons: { gone: 'absent' },
  description:
    'Manage scheduled, manual and event-driven routines of an open project from a paired device with start and control rights.'
})
