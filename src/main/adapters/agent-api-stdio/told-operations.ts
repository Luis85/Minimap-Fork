/**
 * Die Liste der Operationen des stdio-Servers `minimap` (agenten-zugriff/24): Er läuft außerhalb der App und fragt an
 * der Tür, was sein Aufrufer sieht. Ohne Antwort (App aus, ältere App) gilt für `tools/list` der eigene Katalog ganz,
 * denn es kann keinen Grund nennen; die Suche nennt ihn (`seenNow`).
 *
 * Nach der ersten Liste hält er eine Frage offen, auf die die App erst antwortet, wenn sich die Liste ändert
 * (`shared/agent-api/door-list.ts`), und meldet die Änderung. Kommt keine Antwort, fragt er nach `RETRY_MS` erneut.
 */
import { setTimeout as pause } from 'node:timers/promises'
import type { OperationCatalog } from '../../../shared/agent-api/define-operation'
import { idsOf, sameList, type Offered } from '../../../shared/agent-api/door-list'

const RETRY_MS = 30_000
/** So lange warten `tools/list` und die Suche auf die App. */
const LIST_WITHIN_MS = 5_000

export interface OperationList {
  /** Fragt die App; mit `known` antwortet sie erst, wenn ihre Liste davon abweicht. */
  ask(known: readonly string[] | undefined, signal: AbortSignal): Promise<Offered>
  /** Bricht ab, wenn der Server endet. */
  ended: AbortSignal
}

/** Die Antwort der App auf die Frage ohne `known`, spätestens nach `LIST_WITHIN_MS`. */
const toldNow = (list: OperationList) =>
  list.ask(undefined, AbortSignal.any([list.ended, AbortSignal.timeout(LIST_WITHIN_MS)]))

/**
 * Was der Aufrufer jetzt sieht, einmal gefragt, oder warum die App es nicht sagt (agenten-zugriff/41). Zählt nicht als gelesene Liste: Ändert sie sich,
 * bekommt der Client die Meldung trotzdem.
 */
export async function seenNow(
  catalog: OperationCatalog,
  list: OperationList
): Promise<OperationCatalog | { readonly reason: string }> {
  const now = await toldNow(list)
  return 'reason' in now ? now : catalog.filter(({ id }) => now.includes(id))
}

export function toldOperations(catalog: OperationCatalog, list: OperationList, changed: () => Promise<void>) {
  let told: readonly string[] = idsOf(catalog)
  let watching = false

  async function watch(): Promise<void> {
    while (!list.ended.aborted) {
      const now = await list.ask(told, list.ended).catch(() => undefined)
      if (list.ended.aborted) return
      if (!now || 'reason' in now) await pause(RETRY_MS, undefined, { signal: list.ended, ref: false })
      else if (!sameList(now, told)) {
        told = now
        // Scheitert eine Meldung, gilt die nächste Änderung trotzdem.
        await changed().catch(() => undefined)
      }
    }
  }

  return async (): Promise<OperationCatalog> => {
    const now = await toldNow(list)
    told = 'reason' in now ? idsOf(catalog) : now
    if (!watching) {
      watching = true
      // Endet der Server, bricht die Pause ab; das ist kein Fehler.
      watch().catch(() => undefined)
    }
    return catalog.filter(({ id }) => told.includes(id))
  }
}
