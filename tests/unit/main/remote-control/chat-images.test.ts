/** Gesendete Bilder im Verlauf (remote-control/227): was das Handy davon erfährt und was es öffnen darf. */
import { afterEach, expect, it, vi } from 'vitest'
import { imagePath, type RemoteStart } from '@src/shared/remote'
import type { SentImage, SentImageQuery } from '@src/main/ports/native-agent-provider'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { pairedDevice } from '../adapters/remote-control/paired-device'
import { route, shared, startable } from './computer'

const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

const png = 'data:image/png;base64,iVBORw0KGgo='
const stored: SentImage = { type: 'image/png', data: 'iVBORw0KGgo=' }

async function computer(sentImage?: (query: SentImageQuery) => Promise<SentImage | undefined>) {
  const provider = fakeNativeProvider('complete')
  provider.capabilities = async () => ({
    value: {
      ...startable,
      models: startable.models.map((model) => ({ ...model, images: true })),
      features: { ...startable.features, attachments: 'confirmed' as const }
    }
  })
  if (sentImage) provider.sentImage = sentImage
  const { chat } = await shared({ provider })
  const order: Omit<RemoteStart, 'request'> = {
    project: (await chat.starts.projects())[0]!.id,
    provider: 'fake',
    model: 'm',
    effort: null,
    profile: 'read-only',
    folder: 'main',
    prompt: 'Was ist das?'
  }
  async function begin(images?: string[]) {
    const started = await chat.starts.start(
      { ...order, request: crypto.randomUUID(), ...(images && { images }) },
      () => true
    )
    if ('reason' in started) throw Error(started.reason)
    const { id } = started.row
    return { id, history: (await chat.read(id))!.history! }
  }
  return { chat, begin }
}

it('nennt im Verlauf, wo Bilder stehen, ohne ihren Inhalt, und gibt jedes einzeln heraus', async () => {
  const read = vi.fn(async (_query: SentImageQuery) => stored)
  const { chat, begin } = await computer(read)
  const { id, history } = await begin([png, png])
  expect(history.pictures).toEqual([{ at: 0, turn: expect.any(String) }])
  expect(JSON.stringify(history)).not.toContain('base64')
  const { turn } = history.pictures![0]!
  expect(await chat.image(id, turn, 1)).toEqual({ url: png })
  expect(read).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ names: ['bild-1.png', 'bild-2.png'], nth: 0, same: 1, index: 1 })
  )
})

it('nennt keine, wo der Anbieter sie nicht zeigen kann oder keine dabei waren', async () => {
  const { begin } = await computer()
  expect((await begin([png])).history).not.toHaveProperty('pictures')
  const able = await computer(async () => stored)
  expect((await able.begin()).history).not.toHaveProperty('pictures')
})

it('öffnet nur, was in diesem Chat gesendet wurde: kein fremder Chat, Auftrag oder Pfad', async () => {
  const read = vi.fn(async () => stored)
  const { chat, begin } = await computer(read)
  const mine = await begin([png])
  const other = await begin([png])
  const { turn } = mine.history.pictures![0]!
  const { get } = await route(chat)
  const statusOf = async (path: string) => (await get(path)).status
  expect(await statusOf(imagePath(other.id, turn, 0))).toBe(404)
  expect(await statusOf(imagePath(mine.id, crypto.randomUUID(), 0))).toBe(404)
  expect(await statusOf(imagePath(crypto.randomUUID(), turn, 0))).toBe(404)
  expect(await statusOf(imagePath(mine.id, turn, 1))).toBe(404)
  for (const bad of ['..%2F..%2Fetc%2Fpasswd', 'bild-1.png', `${turn}/../x`])
    expect(await statusOf(`/image/${mine.id}/${bad}/0`)).toBeGreaterThanOrEqual(400)
  expect(read).not.toHaveBeenCalled()
  expect(await statusOf(imagePath(mine.id, turn, 0))).toBe(200)
})

it('antwortet so, dass der Browser nichts behält, und nach dem Entkoppeln gar nicht mehr', async () => {
  const { chat, begin } = await computer(async () => stored)
  const { id, history } = await begin([png])
  const { call, devices, id: device, headersOf } = await pairedDevice(chat, cleanups)
  const path = imagePath(id, history.pictures![0]!.turn, 0)
  expect(await headersOf(path)).toMatchObject({ 'cache-control': 'no-store' })
  expect((await call(path)).status).toBe(200)
  await devices.revoke(device)
  const refused = await call(path)
  expect(refused.status).toBe(401)
  expect(refused.data).not.toContain(stored.data)
})

it('gibt nichts heraus, was kein Bild vom Handy sein kann, und nichts, was es nicht mehr gibt', async () => {
  const read = vi.fn<() => Promise<SentImage | undefined>>(async () => ({ type: 'image/svg+xml', data: 'PHN2Zy8+' }))
  const { chat, begin } = await computer(read)
  const { id, history } = await begin([png])
  const { turn } = history.pictures![0]!
  expect(await chat.image(id, turn, 0)).toBeUndefined()
  read.mockResolvedValue(undefined)
  expect(await chat.image(id, turn, 0)).toBeUndefined()
})
