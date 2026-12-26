import { expect, it } from 'vitest'
import { jsonChatOrder } from '@src/main/adapters/app-data/chat-order'
import { APP_FILES } from '@src/main/ports/app-data'
import { failingAppData, memoryAppData } from '@tests/fakes/app-data'

it('behält die Reihenfolge über den Neustart', () => {
  const { appData } = memoryAppData()
  const order = jsonChatOrder(appData)
  expect(order.list()).toEqual([])
  expect(order.save(['b', 'a'])).toBe(true)
  expect(order.list()).toEqual(['b', 'a'])
  expect(jsonChatOrder(appData).list()).toEqual(['b', 'a'])
})

it('nimmt nur gültige Einträge, jeden einmal, und meldet, was sich nicht speichern lässt', () => {
  const stored = (order: unknown) => jsonChatOrder(memoryAppData({ [APP_FILES.chatOrder]: { order } }).appData)
  expect(stored(['a', 7, 'b', 'a']).list()).toEqual(['a', 'b'])
  expect(stored('a').list()).toEqual([])
  const broken = jsonChatOrder(failingAppData({ write: 'io' }))
  expect(broken.save(['a'])).toBe(false)
  expect(broken.list()).toEqual([])
})
