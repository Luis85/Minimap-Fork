import { expect, it } from 'vitest'
import * as v from 'valibot'
import { studioInventorySchema } from '@src/shared/studio/inventory'
import { productModel } from '@src/shared/i18n/de/product-model'
import { inventoryEntries, otherConsumers } from '@src/renderer/src/studio/model-inventory'

it('trennt nicht verfügbare Anbieter, laufende Instanzen und geschlossene Abos ohne Pfade', () => {
  const labels = productModel.activity
  const inventory = v.parse(studioInventorySchema, {
    providers: [{ id: 'a', availability: 'unavailable' }],
    host: false,
    instances: [{ instance: 'f', kind: 'session', owner: 'a', state: 'running', environment: '/privat' }],
    watchers: [
      { id: 1, owner: 'unknown', started: 1, root: '/privat' },
      { id: 2, owner: 'studio', started: 1, hub: 7, ended: 4 },
      { id: 3, owner: 'board', started: 1, hub: 7, last: { kind: 'error', at: 4 } },
      { id: 4, owner: 'explorer', started: 1, hub: 7 },
      { id: 5, owner: 'anderes', started: 1, hub: 8 }
    ]
  })
  expect(JSON.stringify(inventory)).not.toContain('privat')
  expect(inventoryEntries(inventory, labels).map((row) => row.state)).toEqual([
    labels.unavailable,
    labels.unavailable,
    labels.running,
    labels.pending,
    labels.closed,
    labels.error,
    labels.attached,
    labels.attached
  ])
  const watchers = inventory.watchers
  expect(otherConsumers(watchers, watchers[0]!, labels)).toEqual([])
  expect(otherConsumers(watchers, watchers[1]!, labels)).toEqual([])
  expect(otherConsumers(watchers, watchers[2]!, labels)).toEqual(['explorer · 4'])
})
