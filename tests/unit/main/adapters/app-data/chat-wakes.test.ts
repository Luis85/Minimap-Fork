import { expect, it, vi } from 'vitest'
import { jsonChatWakes } from '@src/main/adapters/app-data/chat-wakes'
import { absolutePath, eventIdOf } from '@src/shared/brands'
import { APP_FILES } from '@src/main/ports/app-data'
import { failingAppData, memoryAppData } from '@tests/fakes/app-data'

const file = { file: 'plan.md', text: 'Los', seen: 'a', ids: ['1'] }
const events = {
  environment: absolutePath('/root'),
  allowed: true,
  items: [
    { id: 'x', to: { event: 'ticket.moved', where: { to: 'done' } }, once: false, since: 1, until: 2 },
    { id: 'y', to: { file: 'plan.md', seen: 'a' }, once: true, since: 1, until: 2 }
  ],
  news: [{ id: 'a:1', subscription: 'x', line: 'ticket.moved' }],
  again: { id: 'w', at: 3, reason: 'Nachsehen' },
  cursor: { id: eventIdOf('a', 1), at: 1 },
  woken: [{ id: '1', at: 1 }]
}
const daily = { time: '08:00', text: 'Los', since: 1, sent: { id: '2', at: 2 }, woken: [{ id: '2', at: 2 }] }
const wake = { file, daily, events }

it('behält geweckte Chats über den Neustart und vergisst, was man ausschaltet', () => {
  const { appData } = memoryAppData()
  const wakes = jsonChatWakes(appData)
  expect(wakes.save('a', wake) && wakes.save('b', wake) && wakes.save('b', undefined)).toBe(true)
  const again = jsonChatWakes(appData)
  expect(again.sessions()).toEqual(['a'])
  expect(again.of('a')).toEqual(wake)
})

it('liest die Form von vor den Abos und sagt Bescheid, wenn sich etwas ändert', () => {
  const { appData } = memoryAppData({ [APP_FILES.chatWakes]: { a: file } })
  const wakes = jsonChatWakes(appData)
  expect(wakes.of('a')).toEqual({ file })
  const told = vi.fn()
  const listening = wakes.onSaved(told)
  wakes.save('a', wake)
  expect(told).toHaveBeenCalledOnce()
  listening.dispose()
  expect(wakes.save('b', { daily }) && jsonChatWakes(appData).of('b')).toEqual({ daily })
  wakes.save('b', undefined)
  wakes.save('a', {})
  expect(told).toHaveBeenCalledOnce()
  expect(wakes.sessions()).toEqual([])
})

it('nimmt nur gültige Einträge und meldet, was sich nicht speichern lässt', () => {
  const stored = memoryAppData({ [APP_FILES.chatWakes]: { a: wake, b: { file: 1 }, c: { events: { allowed: 'ja' } } } })
  expect(jsonChatWakes(stored.appData).sessions()).toEqual(['a'])
  const broken = jsonChatWakes(failingAppData({ write: 'io' }))
  expect(broken.save('a', wake)).toBe(false)
  expect(broken.of('a')).toBeUndefined()
})
