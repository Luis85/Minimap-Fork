/**
 * Gleicht das Journal des Zustellers mit den gemeinsamen Ansprüchen ab und fragt von selbst bald erneut, wenn das gerade
 * nicht ging (agent-inbox/71): Eine Sperre von Git weist den Abgleich ab, und ihr Ende meldet niemand.
 */
import type { AbsolutePath } from '../../shared/brands'
import { createRetry } from '../../shared/util/retry'
import type { DeliveryInput } from './delivery-input'
import type { DeliveryJournal } from './delivery-journal'
import type { DeliveryRuntime } from './delivery-turn'

/** So oft fragt er selbst, nach 1, 2, 4, 8 und 16 s; danach sieht nur noch der Takt der Zustellung alle 30 s nach. */
const ATTEMPTS = 5

interface Parts {
  root: AbsolutePath
  journal: DeliveryJournal
  runtime: Pick<DeliveryRuntime, 'dispatch' | 'uuid'>
  input(): DeliveryInput
  enabled(): boolean
  now(): number
}

interface Reactions {
  /** Das Journal hat neue Zeilen. */
  changed(): void
  /** Abgleichen und starten, was darf, wie im Takt der Zustellung. */
  refresh(): Promise<void>
}

export function createReprojection({ root, journal, runtime, input, enabled, now }: Parts, on: Reactions) {
  const again = createRetry(() => void on.refresh().catch(() => undefined), ATTEMPTS)

  /** Der letzte Abgleich blieb offen: Dann sieht auch ohne Fenster der Takt nach. */
  let open = false

  async function run(): Promise<void> {
    const { snapshot, hasCoordinated } = input()
    open = false
    // Ohne festen Checkout meldet das Lesemodell von selbst bald einen neuen Stand.
    if (snapshot.checkout === undefined || !hasCoordinated) return again.stop()
    open = true
    const result = await runtime.dispatch?.reconcile(root, snapshot, journal, now(), runtime.uuid)
    // Kam währenddessen `suspend`, entsteht kein Termin mehr.
    if (result === 'unsettled' && enabled()) return again.later()
    open = false
    again.stop()
    if (result === 'changed') on.changed()
  }

  return { run, isOpen: () => open, stop: () => again.stop() }
}
