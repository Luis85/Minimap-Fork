/** Der Text wartender Nachrichten geht mit dem Chat und mit dem Gerät (remote-control/157), auch auf der Platte. */
import { beforeEach, expect, it, vi } from 'vitest'
import type { AbsolutePath } from '@src/shared/brands'
import { jsonHeldMessages } from '@src/main/adapters/app-data/held-messages'
import { forgetMessages } from '@src/main/device-sessions'
import type { HeldMessages } from '@src/main/ports/held-messages'
import { memoryAppData } from '@tests/fakes/app-data'
import { deviceStock, pairOne } from '@tests/support/device-stock'
import { root, shared } from './computer'

let memory: ReturnType<typeof memoryAppData>
let heldMessages: HeldMessages
beforeEach(() => {
  memory = memoryAppData()
  heldMessages = jsonHeldMessages(memory.appData)
})
const onDisk = () => JSON.stringify(memory.appData.read('held-messages.json'))
const held = (text: string, device?: string) => ({ request: text, id: text, text, device })
/** Chats, die es gibt; `delete` nimmt einen weg und meldet es, wie es das Löschen seines Verlaufs tut. */
function chats(...ids: string[]) {
  const all = new Set(ids)
  const heard = new Set<(root: AbsolutePath) => void>()
  return {
    exists: (id: string) => all.has(id),
    overview: {
      onChanged(listener: (root: AbsolutePath) => void) {
        heard.add(listener)
        return { dispose: () => void heard.delete(listener) }
      }
    },
    delete(id: string) {
      all.delete(id)
      heard.forEach((listener) => listener(root))
    }
  }
}
async function stockWith(count: number) {
  const { devices } = deviceStock()
  await devices.start()
  for (let i = 0; i < count; i++) await pairOne(devices)
  return { devices, ids: devices.list().map(({ id }) => id) }
}

it('löscht sie mit dem Verlauf ihres Chats', () => {
  const sessions = chats('a', 'b')
  heldMessages.save('a', [held('Geheim')])
  heldMessages.save('b', [held('Bleibt')])
  const stop = forgetMessages(sessions, { heldMessages })
  sessions.delete('a')
  expect(heldMessages.sessions()).toEqual(['b'])
  expect(onDisk()).not.toContain('Geheim')
  expect(onDisk()).toContain('Bleibt')
  stop.dispose()
  sessions.delete('b')
  expect(heldMessages.sessions()).toEqual(['b'])
})

it('löscht die eines entfernten Geräts, auch bei ausgeschalteter Freigabe, und lässt die der anderen', async () => {
  const app = await stockWith(2)
  const server = await stockWith(1)
  const [gone, kept] = app.ids
  heldMessages.save('a', [held('Geheim', gone), held('Bleibt', kept), held('Vom Server', server.ids[0])])
  const serving = { devices: server.devices } as unknown as Parameters<typeof forgetMessages>[1]['serving']
  forgetMessages(chats('a'), { heldMessages, devices: app.devices, serving })
  await app.devices.revoke(gone!)
  expect(heldMessages.of('a').map(({ text }) => text)).toEqual(['Bleibt', 'Vom Server'])
  expect(onDisk()).not.toContain('Geheim')
  await app.devices.revokeAll()
  expect(heldMessages.of('a').map(({ text }) => text)).toEqual(['Vom Server'])
  await server.devices.revoke(server.ids[0]!)
  expect(heldMessages.sessions()).toEqual([])
})

it('löscht nichts, solange sich der Bestand der Geräte nicht lesen ließ', () => {
  const { devices } = deviceStock()
  heldMessages.save('a', [held('Bleibt', 'g')])
  const sessions = chats('a', 'b')
  forgetMessages(sessions, { heldMessages, devices, serving: undefined })
  sessions.delete('b')
  expect(heldMessages.of('a')).toHaveLength(1)
})

it('merkt sich zu jeder Nachricht ihr Gerät und verliert sie, wenn der Nutzer es entfernt', async () => {
  const { chat, sessions, open, stock } = await shared({ sources: { heldMessages } })
  await (await open()).start()
  forgetMessages(sessions, { heldMessages, devices: stock.devices, serving: undefined })
  const { id } = (await chat.list())[0]!
  const { sequence } = (await chat.read(id))!
  await chat.send(id, 'Geheim', sequence, () => true)
  expect(onDisk()).toContain('Geheim')
  await stock.devices.revokeAll()
  await vi.waitFor(() => expect(onDisk()).not.toContain('Geheim'))
})
