/** Der Text wartender Nachrichten geht mit dem Gerät (remote-control/157), auch auf der Platte. */
import { beforeEach, expect, it, vi } from 'vitest'
import { jsonHeldMessages } from '@src/main/adapters/app-data/held-messages'
import { forgetMessages } from '@src/main/device-sessions'
import type { HeldMessages } from '@src/main/ports/held-messages'
import { memoryAppData } from '@tests/fakes/app-data'
import { deviceStock, pairOne } from '@tests/support/device-stock'
import { shared } from './computer'

let memory: ReturnType<typeof memoryAppData>
let heldMessages: HeldMessages
beforeEach(() => {
  memory = memoryAppData()
  heldMessages = jsonHeldMessages(memory.appData)
})
const onDisk = () => JSON.stringify(memory.appData.read('held-messages.json'))
const held = (text: string, device?: string) => ({ request: text, id: text, text, device })
async function stockWith(count: number) {
  const { devices } = deviceStock()
  await devices.start()
  for (let i = 0; i < count; i++) await pairOne(devices)
  return { devices, ids: devices.list().map(({ id }) => id) }
}

it('löscht die eines entfernten Geräts, auch bei ausgeschalteter Freigabe, und lässt die der anderen', async () => {
  const app = await stockWith(2)
  const [gone, kept] = app.ids
  heldMessages.save('a', [held('Geheim', gone), held('Bleibt', kept)])
  const stop = forgetMessages({ heldMessages, devices: app.devices })
  await app.devices.revoke(gone!)
  expect(heldMessages.of('a').map(({ text }) => text)).toEqual(['Bleibt'])
  expect(onDisk()).not.toContain('Geheim')
  await app.devices.revokeAll()
  expect(heldMessages.sessions()).toEqual([])
  stop.dispose()
})

it('löscht nichts, solange sich der Bestand der Geräte nicht lesen ließ', () => {
  const { devices } = deviceStock()
  heldMessages.save('a', [held('Bleibt', 'g')])
  let change = () => {}
  forgetMessages({ heldMessages, devices: { ...devices, onChange: (heard) => ((change = heard), () => {}) } })
  change()
  expect(heldMessages.of('a')).toHaveLength(1)
})

it('merkt sich zu jeder Nachricht ihr Gerät und verliert sie, wenn der Nutzer es entfernt', async () => {
  const { chat, open, stock } = await shared({ sources: { heldMessages } })
  await (await open()).start()
  forgetMessages({ heldMessages, devices: stock.devices })
  const { id } = (await chat.list())[0]!
  const { sequence } = (await chat.read(id))!
  await chat.send(id, 'Geheim', sequence, () => true)
  expect(onDisk()).toContain('Geheim')
  await stock.devices.revokeAll()
  await vi.waitFor(() => expect(onDisk()).not.toContain('Geheim'))
})
