/** Ein gekoppeltes Gerät ordnet die Pull Requests eines Projekts im eigenen Baum (remote-control/318). */
import * as v from 'valibot'
import type { ArrangementRefusal } from '../../remote/pulls'
import { deviceInputs } from '../device-inputs'
import { defineOperation, type OwnReasonClass } from '../define-operation'

export const remoteArrangePull = defineOperation({
  id: 'remote.arrange-pull',
  useCase: 'remote-arrange-pull',
  callers: 'device',
  needsApp: true,
  access: 'control',
  effect: 'write',
  input: deviceInputs['remote.arrange-pull'],
  output: v.strictObject({}),
  reasons: { gone: 'absent', within: 'conflict', changed: 'conflict', failed: 'other' } satisfies Record<
    ArrangementRefusal,
    OwnReasonClass
  >,
  description:
    'Move a pull request to another place in the backlog order kept by this computer, from a paired device. Branches, base branches and pull requests on GitHub stay as they are.'
})
