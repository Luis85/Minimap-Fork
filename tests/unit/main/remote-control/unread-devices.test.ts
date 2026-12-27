// Entfernen und Rechte ändern, während sich Bestand oder Journal nicht lesen lassen (agenten-zugriff/59, A28): Ein Fenster mit
// einer älteren Liste hört nie, es sei entfernt, solange nichts entzogen ist. Bestand und Journal sind echte Dateien.
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { devicesOnDisk } from '../agent-api/devices-on-disk.testutil'
import { shareable } from './computer'

const on = { enabled: true }
const off = { enabled: false }
const inspect = { enabled: true, inspect: true }
const unreadableJournal = { notices: [{ kind: 'journal-unreadable' }] }

/** Zwei Geräte auf der Platte und die Freigabe darüber; `device` gehört zu `lost`. */
async function computer() {
  const disk = await devicesOnDisk()
  const device = disk.devices.list()[0]!.id
  const stock = disk.stock()
  const { shares } = shareable({ stock })
  return { ...disk, device, shares, stock }
}

it.each(['in diesem Lauf bekannt', 'seit dem Start unlesbar'])(
  'Entfernen bei unlesbarem Journal, das Gerät %s: heißt ungespeichert, und der nächste Abgleich trägt es ein',
  async (when) => {
    const { shares, stock, start, device, block, folder, lost, kept, names } = await computer()
    if (when === 'in diesem Lauf bekannt') await stock.devices.start()
    const restore = await block(join(folder, 'grants-0001.jsonl'))
    await stock.devices.start()
    expect(await shares.change(on)).toMatchObject({ url: expect.any(String), ...unreadableJournal })

    const removed = await shares.change({ ...on, device })
    expect(removed).toMatchObject({ reason: 'removal-unsaved', unsaved: 'removal-unsaved', ...unreadableJournal })
    expect(await shares.change(inspect)).toMatchObject({ unsaved: 'removal-unsaved' })
    expect(await shares.change({ ...on, save: true })).toMatchObject({ unsaved: 'removal-unsaved' })
    expect(await names()).toEqual(['iPhone', 'Pixel'])

    await restore()
    await shares.change(off)
    const again = await shares.change(on)
    expect(again).toMatchObject({ url: expect.any(String), devices: [{ name: 'Pixel' }] })
    expect([again.unsaved, 'notices' in again]).toEqual([undefined, false])
    expect(await names()).toEqual(['Pixel'])
    for (const devices of [stock.devices, await start()]) {
      expect(devices.recognize(lost)).toBeUndefined()
      expect(devices.recognize(kept)).toBeDefined()
    }
  }
)

it('Ein Recht entziehen bei unlesbarem Journal bleibt ebenso vorgemerkt; erteilt wird so lange keines', async () => {
  const { shares, devices, stock, start, device, block, folder, lost } = await computer()
  await devices.setRights(device, { control: true, start: true })
  const restore = await block(join(folder, 'grants-0001.jsonl'))
  await stock.devices.start()
  expect(await shares.change({ ...off, device, control: false })).toMatchObject({
    reason: 'right-unsaved',
    unsaved: 'right-unsaved'
  })
  expect(await shares.change({ ...off, device, control: true })).toMatchObject({ reason: 'right-not-granted' })
  await restore()
  expect((await shares.change({ ...off, save: true })).unsaved).toBeUndefined()
  for (const one of [stock.devices, await start()])
    expect(one.recognize(lost)).toEqual({ id: device, control: false, start: true })
})

it('Lässt sich nur der Bestand nicht lesen, steht der Widerruf sofort im Journal und gilt, sobald er wieder da ist', async () => {
  const { shares, stock, start, device, block, path, lost, kept } = await computer()
  const restore = await block(path)
  await stock.devices.start()
  const removed = await shares.change({ ...off, device })
  expect(removed).toEqual({ reason: 'off', notices: [{ kind: 'unreadable' }] })
  expect(stock.journal.page({ limit: 1 })).toMatchObject({ entries: [{ kind: 'device-removed', device }] })
  await restore()
  const next = await start()
  expect(next.recognize(lost)).toBeUndefined()
  expect(next.recognize(kept)).toBeDefined()
})

it('Ist das Journal beim Entfernen schon wieder lesbar, gilt es gleich und ist gespeichert', async () => {
  const { shares, stock, device, block, folder, lost, kept, names } = await computer()
  const restore = await block(join(folder, 'grants-0001.jsonl'))
  await stock.devices.start()
  await restore()
  const removed = await shares.change({ ...off, device })
  expect(removed).toMatchObject({ reason: 'off', devices: [{ name: 'Pixel' }] })
  expect(removed.unsaved).toBeUndefined()
  expect(await names()).toEqual(['Pixel'])
  expect([stock.devices.recognize(lost), !!stock.devices.recognize(kept)]).toEqual([undefined, true])
})

it('Lässt sich der Bestand nicht schreiben, nennt das Protokoll den Fehlercode, nie Pfad, Token oder Hash', async () => {
  const { stock, device, detach } = await computer()
  await stock.devices.start()
  const restore = await detach('file')
  await stock.devices.revoke(device)
  const lines = stock.log.error.mock.calls.filter(([operation]) => operation === 'agent-api.devices')
  expect(lines).toEqual([['agent-api.devices', expect.stringMatching(/^write-failed \(E[A-Z]+\)$/)]])
  await restore()
})
