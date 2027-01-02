/** Ändert die Rangfolge von Epics und Features in der Konfiguration des Boards; vor dem Schreiben gilt das Recht des Geräts noch einmal. */
import type { remoteRankBacklog } from '../../../shared/agent-api/operations/remote-rank-backlog'
import { callerScope, type OperationHandler } from '../gate'

export function rankBacklogHandler() {
  const rank: OperationHandler<typeof remoteRankBacklog> = {
    device: true,
    scope: callerScope,
    async run({ device, input, signal }) {
      const authorized = () => !signal.aborted && !device?.recheck() && (device?.current?.() ?? true)
      const done = (await device?.targets.pulls?.rank(input, authorized)) ?? { reason: 'gone' as const }
      return 'reason' in done ? { reason: done.reason } : { ok: true, value: { revision: done.revision } }
    }
  }
  return { 'remote.rank-backlog': rank }
}
