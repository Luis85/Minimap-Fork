import { expect, it } from 'vitest'
import { jsonChatWakes } from '@src/main/adapters/app-data/chat-wakes'
import { APP_FILES } from '@src/main/ports/app-data'
import { failingAppData, memoryAppData } from '@tests/fakes/app-data'

const wake = { file: 'plan.md', text: 'Los', seen: 'a', ids: ['1'] }

it('behält geweckte Chats über den Neustart und vergisst, was man ausschaltet', () => {
  const { appData } = memoryAppData()
  const wakes = jsonChatWakes(appData)
  expect(wakes.save('a', wake) && wakes.save('b', wake) && wakes.save('b', undefined)).toBe(true)
  const again = jsonChatWakes(appData)
  expect(again.sessions()).toEqual(['a'])
  expect(again.of('a')).toEqual(wake)
})

it('nimmt nur gültige Einträge und meldet, was sich nicht speichern lässt', () => {
  const stored = memoryAppData({ [APP_FILES.chatWakes]: { a: wake, b: { file: 1 } } })
  expect(jsonChatWakes(stored.appData).sessions()).toEqual(['a'])
  const broken = jsonChatWakes(failingAppData({ write: 'io' }))
  expect(broken.save('a', wake)).toBe(false)
  expect(broken.of('a')).toBeUndefined()
})
