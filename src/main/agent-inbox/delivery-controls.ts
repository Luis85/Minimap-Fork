import type {
  ManageChain,
  DeliveryControl,
  DeliverySettings,
  DeliveryCommandResult
} from '../../shared/agent-inbox/delivery'
import { controlChanges } from './chain-controls'
import { bundleOf } from './delivery-bundles'
import { controlledDelivery } from './delivery-policy'
import type { DeliveryJournal, DeliveryRecord } from './delivery-journal'
import type { DeliveryStarts } from './delivery-starts'
import type { ActiveTurn, Stop } from './delivery-turn'
type Command = Promise<DeliveryCommandResult>
type Controls = {
  journal: DeliveryJournal
  active: ReadonlyMap<string, ActiveTurn>
  threads(): ReadonlySet<string>
  starts?: DeliveryStarts | undefined
  now(): number
  serial(job: () => Command): Command
  markUncertain(active: ActiveTurn): void
  saveChanges(changes: Parameters<DeliveryJournal['append']>[0]): Command
}
const inChain = ({ row, members }: ActiveTurn, chain: string) =>
  [row, ...members].some(({ correlationId }) => correlationId === chain)

export function createDeliveryControls(parts: Controls) {
  const { journal, active: turns, threads, starts, now, serial, markUncertain, saveChanges } = parts
  function abort(turn: ActiveTurn, cause: Stop): void {
    turn.stop ??= cause
    turn.controller.abort()
  }

  /**
   * Beendet einen laufenden Turn; mit `chain` nimmt er nur deren Aufträge zurück. Hat der Anbieter schon geantwortet, gibt
   * es nichts mehr abzubrechen: Der Turn schließt gewöhnlich ab, und sein Anspruch bekommt seine Quittung.
   */
  function cancel(turn: ActiveTurn, chain?: string): void {
    if (!turn.ended || turn.stop) discard(turn, chain)
  }

  /** Wie `cancel`, auch wenn schon eine Antwort vorliegt: für einen Turn, der erst nach dem Stopp begann. */
  function discard(turn: ActiveTurn, chain?: string): void {
    if (!chain) turn.canceled = 'all'
    else if (turn.canceled !== 'all') turn.canceled = new Set(turn.canceled).add(chain)
    abort(turn, 'user')
    // Nach der Prozessbestätigung bleibt Zeit für die Rückmeldung des Workers.
    turn.grace ??= setTimeout(() => markUncertain(turn), 5_000)
    turn.grace.unref()
  }

  const turnOf = (id: string): ActiveTurn | undefined =>
    turns.get(id) ?? [...turns.values()].find(({ members }) => members.some((row) => row.id === id))

  /** Stoppt den Turn sofort; war er nur reserviert, sobald der laufende Schritt der Warteschlange ihn begonnen hat. */
  function stop(id: string): Command {
    const active = turnOf(id)
    if (active) {
      cancel(active)
      return Promise.resolve({ ok: true })
    }
    return serial(async () => {
      const started = turnOf(id)
      if (started) {
        discard(started)
        return { ok: true }
      }
      if (journal.deliveries.has(id) && !journal.available) return { reason: 'unavailable' }
      return { reason: journal.deliveries.has(id) ? 'invalid-transition' : 'missing' }
    })
  }

  /**
   * Der Auftrag nach der Aktion. Wartet er nur ohne Fenster auf den Nutzer (`./delivery-starts.ts`), bleibt er beim
   * Starten, wie er ist: Der Tipp ist keine Freigabe, die später oder in der App noch gälte, und hebt kein Limit auf.
   */
  function controlled(row: DeliveryRecord, action: DeliveryControl['action']): DeliveryRecord | undefined {
    if (action === 'run' && starts?.holds(row, journal.deliveries.values())) return row
    return controlledDelivery(row, action, now())
  }

  function control({ id, action }: DeliveryControl): Promise<DeliveryCommandResult> {
    if (action === 'stop') return stop(id)
    return serial(async () => {
      const row = journal.deliveries.get(id)
      if (!row) return { reason: 'missing' }
      if (!journal.available) return { reason: 'unavailable' }
      // Ein Bündel lief als ein Turn, darum gilt die Aktion allen seinen Nachrichten.
      const rows = bundleOf(row, journal.deliveries.values())
      const deliveries = rows.flatMap((entry) => controlled(entry, action) ?? [])
      if (deliveries.length !== rows.length) return { reason: 'invalid-transition' }
      if (action !== 'cancel') starts?.tapped(rows)
      return saveChanges({ deliveries })
    })
  }

  /** Bricht die Turns der Kette ab und nennt sie. */
  function cancelChain(chain: string): ReadonlySet<ActiveTurn> {
    const affected = new Set([...turns.values()].filter((turn) => inChain(turn, chain)))
    for (const turn of affected) cancel(turn, chain)
    return affected
  }

  /**
   * Notstopp und Kettenende brechen ab, bevor sie sich in die Warteschlange stellen: Sie kann Sekunden stehen (AGENT-34),
   * und eine Antwort aus dieser Zeit kam nach dem Stopp. Was sie bis dahin noch startet, hält beim Notstopp `stopping`
   * der Zustellung zurück; beim Kettenende endet es, sobald die Kette beendet ist.
   */
  function manage(command: ManageChain): Promise<DeliveryCommandResult> {
    if (command.action === 'emergency') for (const turn of turns.values()) cancel(turn)
    const before = command.action === 'end' ? cancelChain(command.correlationId) : undefined
    return serial(async () => {
      const changes = controlChanges(journal, command, now())
      if (!changes) return { reason: 'invalid-transition' }
      const result = await saveChanges(changes)
      if (command.action === 'end')
        for (const turn of turns.values())
          if (!before?.has(turn) && inChain(turn, command.correlationId)) discard(turn, command.correlationId)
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

  return { abort, cancel, control, configure, manage, pauseThread }
}
