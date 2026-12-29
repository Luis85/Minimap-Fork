/** Die Kennungen der offenen Projekte gelten für die laufende Freigabe (agenten-zugriff/53, E235). */
import * as v from 'valibot'
import { remoteProjects as projects } from '../../remote'
import { defineOperation } from '../define-operation'

/** Nur mit Startrecht erfährt das Gerät, ob ein neuer Worktree möglich ist (E235) und ob im Hauptordner jemand arbeitet. */
export const deviceProjects = v.array(
  v.object({ ...projects.item.entries, worktree: v.optional(v.boolean()), shared: v.optional(v.literal(true)) })
)
export const deviceConnections = v.array(
  v.object({
    id: v.string(),
    state: v.picklist(['ready', 'signed-out', 'unavailable'])
  })
)

export const remoteProjectsOperation = defineOperation({
  id: 'remote.projects',
  useCase: 'remote-projects',
  callers: 'device',
  wholeProfile: true,
  needsApp: true,
  access: 'see',
  effect: 'read',
  input: v.strictObject({}),
  output: deviceProjects,
  reasons: {},
  description:
    'List the open projects visible to a paired device by name and temporary identifier. With permission to start sessions, each project also reports whether it supports a new worktree.'
})
