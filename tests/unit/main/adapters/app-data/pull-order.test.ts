import { expect, it } from 'vitest'
import { jsonPullOrder } from '@src/main/adapters/app-data/pull-order'
import { APP_FILES } from '@src/main/ports/app-data'
import { failingAppData, memoryAppData } from '@tests/fakes/app-data'

it('behält Baum und Reihenfolge je Projekt über den Neustart', () => {
  const { appData } = memoryAppData()
  const store = jsonPullOrder(appData)
  expect(store.of('shop')).toEqual({ under: {}, order: [] })
  expect(store.save('shop', { under: { b: 'a' }, order: ['b', 'a'] })).toBe(true)
  expect(store.save('blog', { under: {}, order: ['c'] })).toBe(true)
  for (const read of [store, jsonPullOrder(appData)]) {
    expect(read.of('shop')).toEqual({ under: { b: 'a' }, order: ['b', 'a'] })
    expect(read.of('blog')).toEqual({ under: {}, order: ['c'] })
  }
})

it('nimmt nur gültige Einträge und meldet, was sich nicht speichern lässt', () => {
  const stored = (content: unknown) => jsonPullOrder(memoryAppData({ [APP_FILES.pullOrder]: content }).appData)
  const mixed = stored({ shop: { under: { b: 'a', c: 7 }, order: ['a', 7, 'b', 'a'] }, blog: 'x' })
  expect(mixed.of('shop')).toEqual({ under: { b: 'a' }, order: ['a', 'b'] })
  expect(mixed.of('blog')).toEqual({ under: {}, order: [] })
  expect(stored('a').of('shop')).toEqual({ under: {}, order: [] })
  const broken = jsonPullOrder(failingAppData({ write: 'io' }))
  expect(broken.save('shop', { under: {}, order: ['a'] })).toBe(false)
  expect(broken.of('shop').order).toEqual([])
})
