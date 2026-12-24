import type {
  ManageChain,
  DeliveryControl,
  DeliverySettings,
  DeliveryCommandResult
} from '../../shared/agent-inbox/delivery'
import { controlChanges } from './chain-controls'
import { bundleOf } from './delivery-bundles'
import { controlledDelivery } from './delivery-policy'
import type { DeliveryJournal } from './delivery-journal'
import type { ActiveTurn, Stop } from './delivery-turn'
type Command = Promise<DeliveryCommandResult>
type Controls = {
  journal: DeliveryJournal
  active: ReadonlyMap<string, ActiveTurn>
  threads(): ReadonlySet<string>
  now(): number
  serial(job: () => Command): Command
  markUncertain(active: ActiveTurn): void
  saveChanges(changes: Parameters<DeliveryJournal['append']>[0]): Command
}
export function createDeliveryControls(parts: Controls) {
  const { journal, active: turns, threads, now, serial, markUncertain, saveChanges } = parts
  function abort(turn: ActiveTurn, cause: Stop): void {
    turn.stop ??= cause
    turn.controller.abort()
  }

  function control({ id, action }: DeliveryControl): Promise<DeliveryCommandResult> {
    const active = turns.get(id) ?? [...turns.values()].find(({ members }) => members.some((row) => row.id === id))
    if (action === 'stop' && active) {
      abort(active, 'user')
      // Nach der Prozessbestätigung bleibt Zeit für die Rückmeldung des Workers.
      active.grace ??= setTimeout(() => markUncertain(active), 5_000)
      active.grace.unref()
      return Promise.resolve({ ok: true })
    }
    return serial(async () => {
      const row = journal.deliveries.get(id)
      if (!row) return { reason: 'missing' }
      if (!journal.available) return { reason: 'unavailable' }
      // Ein Bündel lief als ein Turn, darum gilt die Aktion allen seinen Nachrichten.
      const rows = bundleOf(row, journal.deliveries.values())
      const deliveries = rows.flatMap((entry) => controlledDelivery(entry, action, now()) ?? [])
      if (deliveries.length !== rows.length) return { reason: 'invalid-transition' }
      return saveChanges({ deliveries })
    })
  }

  function manage(command: ManageChain): Promise<DeliveryCommandResult> {
    return serial(async () => {
      const changes = controlChanges(journal, command, now())
      if (!changes) return { reason: 'invalid-transition' }
      const result = await saveChanges(changes)
      if (command.action === 'emergency' || command.action === 'end') {
        for (const [id, { row, members }] of turns) {
          const chains = [row, ...members].map(({ correlationId }) => correlationId)
          if (command.action === 'emergency' || chains.includes(command.correlationId))
            void control({ id, action: 'stop' })
        }
      }
      return result
    })
  }
  function configure(settings: DeliverySettings): Promise<DeliveryCommandResult> {
    return serial(() => saveChanges({ settings }))
  }

  function pauseThread(threadId: string, paused: boolean): Promise<DeliveryCommandResult> {
    return serial(async () => {
      if (!threads().has(threadId) && ![...journal.deliveries.values()].some((row) => row.threadId === threadId))
        return { reason: 'missing' }
      const next = new Set(journal.pausedThreads)
      if (paused) next.add(threadId)
      else next.delete(threadId)
      return saveChanges({ pausedThreads: [...next] })
    })
  }

  return { abort, control, configure, manage, pauseThread }
}
