/** Ein gekoppeltes Gerät sieht nur Kennung und Anzeigenamen der offenen Projekte. */
import type { remoteProjectsOperation as remoteProjects } from '../../../shared/agent-api/operations/remote-projects'
import { callerScope, type OperationHandler } from '../gate'

export function projectHandlers() {
  const projects: OperationHandler<typeof remoteProjects> = {
    device: true,
    scope: callerScope,
    async run({ device }) {
      const open = await device?.targets.projects?.()
      if (!open) return { reason: 'operation-failed' }
      return { ok: true, value: open.map(({ id, name }) => ({ id, name })) }
    }
  }
  return { 'remote.projects': projects }
}
