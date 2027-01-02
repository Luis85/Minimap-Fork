/** Die eigenen Checks eines Pull Requests am gekoppelten Gerät (checks/21): Was dahinter liegt, weiß die Fähigkeit `project-checks`. */
import type { remoteChangePullCheck } from '../../../shared/agent-api/operations/remote-change-pull-check'
import { callerScope, type OperationHandler } from '../gate'
import type { CheckHandlerParts } from './check-handlers'
import { stillAllowed } from './still-allowed'

export function pullCheckHandler({ projectChecks }: Pick<CheckHandlerParts, 'projectChecks'>) {
  const change: OperationHandler<typeof remoteChangePullCheck> = {
    device: true,
    scope: callerScope,
    async run(call) {
      const { input, device, scope } = call
      const pull = await device?.targets.pulls?.recordOf(input.project, input.order.pull)
      if (pull === undefined) return { reason: 'gone' }
      const provider = projectChecks?.()
      if (!provider) return { reason: 'failed' }
      // Zwischen Annahme und Auftrag kann der Rechner das Recht entziehen.
      if (!stillAllowed(call)) return { reason: 'access-revoked' }
      const done = await provider.change({ environment: scope.environment, pull, change: input.order.change })
      if ('value' in done) return { ok: true, value: done.value }
      // `unavailable`: Die Erweiterung ging inzwischen aus.
      return { reason: done.reason === 'unavailable' ? 'failed' : done.reason }
    }
  }
  return { 'remote.change-pull-check': change }
}
