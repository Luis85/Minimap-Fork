/** Ändert nur die eigene Ordnung am Rechner; vor dem Schreiben gilt das Recht des Geräts noch einmal. */
import type { remoteArrangePull } from '../../../shared/agent-api/operations/remote-arrange-pull'
import { callerScope, type OperationHandler } from '../gate'

export function arrangePullHandler() {
  const arrange: OperationHandler<typeof remoteArrangePull> = {
    device: true,
    scope: callerScope,
    async run({ device, input, signal }) {
      const { project, ...order } = input
      const authorized = () => !signal.aborted && !device?.recheck() && (device?.current?.() ?? true)
      const done = await device?.targets.pulls?.arrange(project, order, authorized)
      const reason = done ? done.reason : 'gone'
      return reason ? { reason } : { ok: true, value: {} }
    }
  }
  return { 'remote.arrange-pull': arrange }
}
