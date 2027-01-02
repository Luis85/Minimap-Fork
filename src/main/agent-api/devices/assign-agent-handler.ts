/** Hängt Sessions an einen Agenten (remote-control/535); vor dem Speichern gilt das Recht des Geräts noch einmal. */
import type { remoteAssignAgent } from '../../../shared/agent-api/operations/remote-assign-agent'
import { callerScope, type OperationHandler } from '../gate'
import { stillAllowed } from './still-allowed'

export function assignAgentHandler() {
  const assign: OperationHandler<typeof remoteAssignAgent> = {
    device: true,
    scope: callerScope,
    async run(call) {
      const { reason } = (await call.device?.targets.assign?.(call.input, () => stillAllowed(call))) ?? {
        reason: 'gone' as const
      }
      return reason ? { reason } : { ok: true, value: {} }
    }
  }
  return { 'remote.assign-agent': assign }
}
