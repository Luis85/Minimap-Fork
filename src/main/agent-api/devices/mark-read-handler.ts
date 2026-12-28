/** Merkt sich, bis wohin ein Gerät einen Chat gezeigt hat (remote-control/294). Lesen genügt dafür: Am Chat ändert es nichts. */
import type { remoteMarkRead } from '../../../shared/agent-api/operations/remote-mark-read'
import { callerScope, type OperationHandler } from '../gate'

export function markReadHandler() {
  const mark: OperationHandler<typeof remoteMarkRead> = {
    device: true,
    scope: callerScope,
    async run({ device, input }) {
      const kept = device?.recheck() ? undefined : device?.targets.seen?.(input)
      if (kept === undefined) return { reason: 'gone' }
      return kept ? { ok: true, value: {} } : { reason: 'failed' }
    }
  }
  return { 'remote.mark-read': mark }
}
