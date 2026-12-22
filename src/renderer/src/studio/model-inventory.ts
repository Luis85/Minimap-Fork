import type { StudioInventory } from '../../../shared/studio/inventory'
import type { productModel } from '../../../shared/i18n/de/product-model'

type Labels = typeof productModel.activity
type Watcher = StudioInventory['watchers'][number]
export interface InventoryEntry {
  key: string
  name: string
  kind: string
  state: string
  group: 'providers' | 'instances' | 'watchers'
  watcher?: Watcher
}

const owner = (name: string, labels: Labels) => (name === 'unknown' ? labels.unknown : name)

function watcherState(row: Watcher, labels: Labels) {
  if (row.ended !== undefined) return labels.closed
  if (row.last?.kind === 'error') return labels.error
  return row.hub === undefined ? labels.pending : labels.attached
}

export function inventoryEntries(data: StudioInventory, labels: Labels): InventoryEntry[] {
  return [
    ...data.providers.map(({ id, availability }): InventoryEntry => ({
      key: 'provider:' + id,
      name: id,
      kind: labels.provider,
      state: labels[availability],
      group: 'providers'
    })),
    {
      key: 'host',
      name: labels.host,
      kind: labels.provider,
      state: data.host ? labels.registered : labels.unavailable,
      group: 'providers'
    },
    ...data.instances.map(({ instance, owner: name, kind, state }): InventoryEntry => ({
      key: 'run:' + instance,
      name: owner(name, labels),
      kind: labels[kind],
      state: labels[state],
      group: 'instances'
    })),
    ...data.watchers.map((watcher): InventoryEntry => ({
      key: 'watch:' + watcher.id,
      name: owner(watcher.owner, labels),
      kind: watcher.hub === undefined ? labels.consumer : labels.watcher + ' ' + watcher.hub,
      state: watcherState(watcher, labels),
      group: 'watchers',
      watcher
    }))
  ]
}

/** Nur aktive Verbraucher derselben Momentaufnahme und derselben Quelle. */
export function otherConsumers(watchers: Watcher[], current: Watcher, labels: Labels) {
  if (current.hub === undefined || current.ended !== undefined) return []
  return watchers
    .filter((row) => row.id !== current.id && row.hub === current.hub && row.ended === undefined)
    .map((row) => owner(row.owner, labels) + ' · ' + row.id)
}
