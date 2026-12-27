/** Die Kennungen der offenen Projekte gelten für die laufende Freigabe (agenten-zugriff/53, E235). */
import * as v from 'valibot'
import { remoteProjects as projects } from '../../remote'
import { defineOperation } from '../define-operation'

export const remoteProjectsOperation = defineOperation({
  id: 'remote.projects',
  useCase: 'remote-projects',
  callers: 'device',
  wholeProfile: true,
  needsApp: true,
  access: 'see',
  effect: 'read',
  input: v.strictObject({}),
  output: projects,
  reasons: {},
  description: 'List the open projects visible to a paired device by name and temporary identifier.'
})
