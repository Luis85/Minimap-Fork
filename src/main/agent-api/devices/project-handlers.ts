/** Startangaben nur für Geräte, die Sessions starten dürfen. */
import type { remoteProjectsOperation as remoteProjects } from '../../../shared/agent-api/operations/remote-projects'
import { callerScope, type OperationHandler } from '../gate'

export function projectHandlers() {
  const projects: OperationHandler<typeof remoteProjects> = {
    device: true,
    scope: callerScope,
    async run({ device }) {
      const open = await device?.targets.projects?.()
      if (!open) return { reason: 'operation-failed' }
      const starts = device?.caller.start && device.targets.starts
      const value = await Promise.all(
        open.map(async ({ id, name }) => {
          if (!starts) return { id, name }
          const [worktree, shared] = await Promise.all([starts.worktree(id), starts.shared(id)])
          return { id, name, worktree, ...(shared && { shared: true as const }) }
        })
      )
      return { ok: true, value }
    }
  }
  return { 'remote.projects': projects }
}
