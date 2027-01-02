/** Ruhende Verbindungen, Abrisse und kleine Antworten am Server (remote-control/380). */
import { randomUUID } from 'node:crypto'
import { request } from 'node:https'
import { gunzipSync } from 'node:zlib'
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

it('komprimiert lange Antworten für ein Handy, das es annimmt, und lässt kurze, wie sie sind', async () => {
  const chat = fakeRemoteChat()
  const phone = await pairedDevice(chat, cleanups)
  const fetched = (path: string, encoding: string) =>
    new Promise<{ encoding: string | undefined; body: Buffer }>((resolve, reject) => {
      const headers = { Authorization: `Bearer ${phone.token}`, 'Accept-Encoding': encoding }
      const sent = request(phone.url + path, { headers, rejectUnauthorized: false }, (response) => {
        const parts: Buffer[] = []
        response.on('data', (part: Buffer) => parts.push(part))
        response.on('end', () =>
          resolve({ encoding: response.headers['content-encoding'], body: Buffer.concat(parts) })
        )
      })
      sent.on('error', reject).end()
    })
  expect((await fetched('/sessions', 'gzip, br')).encoding).toBeUndefined()
  const title = 'Ein langer Titel. '.repeat(500)
  chat.list = async () => [{ id: 'a', title, project: 'P', provider: 'codex', status: 'free', kind: 'native' }] as never
  const whole = await fetched('/sessions', 'identity')
  const small = await fetched('/sessions', 'gzip, br')
  expect([whole.encoding, small.encoding]).toEqual([undefined, 'gzip'])
  expect(small.body.length).toBeLessThan(whole.body.length / 10)
  expect(gunzipSync(small.body)).toEqual(whole.body)
})
