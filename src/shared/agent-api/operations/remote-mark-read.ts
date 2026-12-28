/** Ein gekoppeltes Gerät hat das Ende eines Chats gezeigt (remote-control/294). */
import * as v from 'valibot'
import { deviceInputs } from '../device-inputs'
import { defineOperation } from '../define-operation'

export const remoteMarkRead = defineOperation({
  id: 'remote.mark-read',
  useCase: 'remote-mark-read',
  callers: 'device',
  needsApp: true,
  access: 'control',
  effect: 'write',
  input: deviceInputs['remote.mark-read'],
  output: v.strictObject({}),
  reasons: { gone: 'absent', failed: 'other' },
  description:
    'A paired device showed the end of a chat up to "sequence". The chat no longer counts as unread on any device until its agent writes or asks again.'
})
