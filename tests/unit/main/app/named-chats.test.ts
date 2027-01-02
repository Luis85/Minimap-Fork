/** Starten und Verbinden eines Anbieters stehen mit Namen in der Aufzeichnung (remote-control/350). */
import { expect, it, vi } from 'vitest'
import { namedChats } from '@src/main/app/named-chats'
import { createMainThreadWatch } from '@src/main/diagnostics/main-thread'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'

it('benennt Start und Verbinden bei jedem Anbieter und bleibt dasselbe Modul', async () => {
  const watch = createMainThreadWatch({ warn: vi.fn() })
  const [first, second, account] = [fakeNativeProvider(), fakeNativeProvider(), fakeNativeProvider()]
  const starts = [first, second, account].map((provider) =>
    vi.spyOn(provider, 'start').mockResolvedValue({ value: undefined } as never)
  )
  vi.spyOn(account, 'resume').mockResolvedValue({ reason: 'connection-lost' })
  const later = (id: string) => (id === 'konto' ? account : undefined)
  const chats = namedChats({ provider: first, others: [second], later }, watch)
  watch.recording.start(1)
  const input = {} as Parameters<typeof first.start>[0]
  await chats.provider.start(input)
  await chats.others[0]?.start(input)
  await chats.later('konto')?.start(input)
  await chats.later('konto')?.resume({} as never, () => {})
  for (const start of starts) expect(start).toHaveBeenCalledExactlyOnceWith(input)
  const read = JSON.stringify(watch.recording.read())
  expect(read).toContain('"chats.start"')
  expect(read).toContain('"chats.resume"')
  expect(chats.later('konto')).toBe(chats.later('konto'))
  expect(chats.later('fremd')).toBeUndefined()
})
