/** Eine ruhende Verbindung schließt der Rechner nicht, bevor das Handy wieder fragt (remote-control/380). */
import { randomUUID } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { pairedDevice } from './paired-device'

const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

/** So lange ruht das Handy höchstens zwischen zwei Anfragen (`WITH_STREAM_MS` in `use-live.ts`). */
const QUIET_S = 15

it('hält sie länger offen, als das Handy in Ruhe wartet', async () => {
  const phone = await pairedDevice(fakeRemoteChat(), cleanups)
  const { 'keep-alive': kept } = await phone.headersOf('/sessions')
  expect(Number(/timeout=(\d+)/.exec(String(kept))?.[1])).toBeGreaterThan(QUIET_S + 5)
})

it('führt einen Auftrag nur einmal aus, wenn die Verbindung nach der Annahme abreißt und er noch einmal kommt', async () => {
  const chat = fakeRemoteChat()
  const send = vi.spyOn(chat, 'send')
  const phone = await pairedDevice(chat, cleanups, { control: true, start: true })
  const order = { id: randomUUID(), sequence: 1, prompt: 'Weiter', request: randomUUID() }
  const torn = await phone.send('/prompt', order)
  torn.on('error', () => {})
  await vi.waitFor(() => expect(send).toHaveBeenCalledOnce())
  torn.destroy()
  const again = await phone.call('/prompt', order)
  expect(await phone.call('/outcome', { request: order.request })).toEqual(again)
  expect(send).toHaveBeenCalledOnce()
})
