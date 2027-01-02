// Wer Berichte am Server lesen und das Anlegen erlauben darf (remote-control/143), geprüft mit gültigem Zugang.
import { afterEach, expect, it, vi } from 'vitest'
import type { RemotePages } from '@src/main/ports/remote-control'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { pairedDevice } from './paired-device'

const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

const project = crypto.randomUUID()
function computer() {
  const row = { id: 'stand', title: 'Stand', purpose: 'report' as const, project: 'shop', changedMs: 1 }
  const pages = {
    list: vi.fn<RemotePages['list']>(async () => ({ rows: [row], projects: [] })),
    read: vi.fn<RemotePages['read']>(async (id) => (id === 'stand' ? { row, links: {} } : undefined)),
    ticket: vi.fn<RemotePages['ticket']>(async (_id, ticket) => ({ ticket, title: 'Kasse', text: 'Inhalt' })),
    file: vi.fn<RemotePages['file']>(async () => undefined),
    allow: vi.fn<RemotePages['allow']>(async (_order, authorized) => (authorized() ? {} : { reason: 'missing' }))
  }
  return { chat: fakeRemoteChat({ pages }), pages }
}

it('lässt jedes gekoppelte Gerät lesen', async () => {
  const { chat, pages } = computer()
  const { call } = await pairedDevice(chat, cleanups)
  expect((await call('/pages')).status).toBe(200)
  expect((await call('/page/stand')).status).toBe(200)
  expect((await call('/page/fehlt')).status).toBe(404)
  expect((await call('/page-ticket/stand/remote-control/143')).status).toBe(200)
  expect(pages.ticket).toHaveBeenCalledExactlyOnceWith('stand', 'remote-control/143')
})

it.each(['/page-ticket/stand', '/page-ticket/stand/..%2f..%2fgeheim', '/page-ticket/stand/a/b/12'])(
  'nimmt „%s“ nicht an',
  async (path) => {
    const { chat, pages } = computer()
    const { call } = await pairedDevice(chat, cleanups)
    expect((await call(path)).status).toBe(400)
    expect(pages.ticket).not.toHaveBeenCalled()
  }
)

it('erlaubt das Anlegen nur mit dem Recht für Freigaben', async () => {
  const { chat, pages } = computer()
  const { call, grant } = await pairedDevice(chat, cleanups, { start: true })
  expect((await call('/pages', { project, on: true })).status).toBe(403)
  expect(pages.allow).not.toHaveBeenCalled()
  await grant({ control: true })
  expect(await call('/pages', { project, on: false })).toEqual({ status: 200, data: '{}' })
  expect((await call('/pages', { project: 'shop', on: true })).status).toBe(400)
  expect(pages.allow).toHaveBeenCalledOnce()
})
