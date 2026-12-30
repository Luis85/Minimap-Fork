// Was die Zahl wartender Pull Requests preisgibt, geprüft am Server mit gültigem Zugang.
import { afterEach, expect, it } from 'vitest'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { pairedDevice } from './paired-device'

const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

it('zählt wartende Pull Requests, solange es den Bereich gibt', async () => {
  const chat = fakeRemoteChat()
  let on = true
  chat.pulls.available = () => on
  chat.pulls.waiting = async () => ({ pulls: ['p'], others: [] })
  const phone = await pairedDevice(chat, cleanups)
  expect(await phone.call('/waiting')).toEqual({ status: 200, data: '{"pulls":["p"],"others":[]}' })
  on = false
  expect((await phone.call('/waiting')).status).toBe(404)
})
