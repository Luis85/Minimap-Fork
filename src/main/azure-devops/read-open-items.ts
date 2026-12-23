/**
 * Alle offenen Work Items eines Projekts (azure-devops/03): Zustände je Art, dann Nummern, dann Pakete. Es kommt alles
 * oder ein Grund, nie ein Teil.
 */
import type { AzureConnection } from '../../shared/azure-devops/connection'
import type { FetchProgress, FetchReason } from '../../shared/azure-devops/backlog'
import {
  isClosedCategory,
  WORK_ITEMS_AT_ONCE,
  type AzureAnswer,
  type AzureDevOps,
  type WorkItem,
  type WorkItemType
} from '../ports/azure-devops'

/** Höchstens so viele Work Items je Abruf (Entscheidung 15 im Plan). */
const WORK_ITEM_LIMIT = 2000

export interface OpenItem {
  item: WorkItem
  category: string | undefined
}

/** Die Kategorie des Zustands: Derselbe Name kann je Art etwas anderes heißen. */
function categories(types: readonly WorkItemType[]) {
  const byType = new Map(
    types.map(({ name, states }) => [name, new Map(states.map((state) => [state.name, state.category]))])
  )
  return ({ type, state }: WorkItem): string | undefined => byType.get(type)?.get(state)
}

interface Reading {
  azure: AzureDevOps
  connection: AzureConnection
  signal: AbortSignal
  /** Ob die Verbindung noch bestätigt ist: Sonst geht kein weiterer Aufruf an den Dienst. */
  allowed(): Promise<boolean>
  progress(now: FetchProgress): void
}

export async function readOpenItems(reading: Reading): Promise<{ value: OpenItem[] } | { reason: FetchReason }> {
  const { azure, connection, signal, allowed, progress } = reading
  const asked = async <T>(call: () => Promise<AzureAnswer<T>>): Promise<{ value: T } | { reason: FetchReason }> =>
    (await allowed()) ? call() : { reason: 'changed' }

  const types = await asked(() => azure.workItemTypes(connection, signal))
  if ('reason' in types) return types
  const ids = await asked(() => azure.openWorkItemIds(connection, types.value, WORK_ITEM_LIMIT + 1, signal))
  if ('reason' in ids) return ids
  if (ids.value.length > WORK_ITEM_LIMIT) return { reason: 'too-many' }

  const items: WorkItem[] = []
  const total = ids.value.length
  progress({ done: 0, total })
  while (items.length < total) {
    const batch = ids.value.slice(items.length, items.length + WORK_ITEMS_AT_ONCE)
    const read = await asked(() => azure.workItems(connection, batch, signal))
    if ('reason' in read) return read
    const byId = new Map(read.value.map((item) => [item.id, item]))
    const found = batch.flatMap((id) => byId.get(id) ?? [])
    if (found.length < batch.length) return { reason: 'unavailable' }
    items.push(...found)
    progress({ done: items.length, total })
  }
  const categoryOf = categories(types.value)
  // Seit der Abfrage kann eines erledigt worden sein.
  const open = items.map((item) => ({ item, category: categoryOf(item) }))
  return { value: open.filter(({ category }) => !isClosedCategory(category)) }
}
