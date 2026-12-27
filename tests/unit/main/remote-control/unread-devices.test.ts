// Entfernen und Rechte ändern, während sich Bestand oder Journal nicht lesen lassen (agenten-zugriff/59, A28): Ein Fenster mit
// einer älteren Liste hört nie, es sei entfernt, solange nichts entzogen ist. Bestand und Journal sind echte Dateien.
import { readFile } from 'node:fs/promises'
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
  'Entfernen bei unlesbarem Journal, das Gerät %s: gilt auch nach einem Neustart, und der nächste Abgleich trägt es ein',
  async (when) => {
    const { shares, stock, start, device, block, folder, lost, kept, names } = await computer()
    if (when === 'in diesem Lauf bekannt') await stock.devices.start()
    const restore = await block(join(folder, 'grants-0001.jsonl'))
    await stock.devices.start()
    expect(await shares.change(on)).toMatchObject({ url: expect.any(String), ...unreadableJournal })

    const removed = await shares.change({ ...on, device })
    expect(removed).toMatchObject({ url: expect.any(String), ...unreadableJournal })
    // Nur das Journal fehlt: Der Bestand nennt das Gerät nicht mehr, das andere bleibt darin.
    expect(removed.unsaved).toBeUndefined()
    expect(await names()).toEqual(['Pixel'])
    // Dasselbe noch einmal, etwa aus einem zweiten Fenster, ändert daran nichts.
    expect((await shares.change({ ...on, device })).unsaved).toBeUndefined()
    expect((await shares.change(inspect)).unsaved).toBeUndefined()

    await restore()
    const restarted = await start()
    expect(restarted.recognize(lost)).toBeUndefined()
    expect(restarted.recognize(kept)).toBeDefined()
    expect(stock.journal.page({ limit: 1 })).toMatchObject({ entries: [{ kind: 'device-paired' }] })

    // Die Vormerkung fürs Journal blieb.
    await shares.change(off)
    const again = await shares.change(on)
    expect(again).toMatchObject({ url: expect.any(String), devices: [{ name: 'Pixel' }] })
    expect([again.unsaved, 'notices' in again]).toEqual([undefined, false])
    expect(await names()).toEqual(['Pixel'])
    expect(stock.journal.page({ limit: 1 })).toMatchObject({ entries: [{ kind: 'device-removed', device }] })
    for (const devices of [stock.devices, await start()]) {
      expect(devices.recognize(lost)).toBeUndefined()
      expect(devices.recognize(kept)).toBeDefined()
    }
  }
)

it('Ein Recht entziehen bei unlesbarem Journal nimmt im Bestand nur das Recht; erteilt wird so lange keines', async () => {
  const { shares, devices, stock, start, device, block, folder, lost, names } = await computer()
  await devices.setRights(device, { control: true, start: true })
  const restore = await block(join(folder, 'grants-0001.jsonl'))
  await stock.devices.start()
  expect(await shares.change({ ...off, device, control: false })).toEqual({
    reason: 'off',
    ...unreadableJournal
  })
  expect(await names()).toEqual(['iPhone', 'Pixel'])
  expect(await shares.change({ ...off, device, control: true })).toMatchObject({ reason: 'right-not-granted' })
  await restore()
  expect((await start()).recognize(lost)).toEqual({ id: device, control: false, start: true })
  await shares.change({ ...off, save: true })
  expect(stock.journal.page({ limit: 1 })).toMatchObject({
    entries: [{ kind: 'device-right-withdrawn', device, right: 'control' }]
  })
  for (const one of [stock.devices, await start()])
    expect(one.recognize(lost)).toEqual({ id: device, control: false, start: true })
})

it('Ein zweites Gerät geht bei unlesbarem Journal ebenso, auch wenn das erste schon nicht mehr im Bestand steht', async () => {
  const { shares, devices, stock, start, device, block, folder, lost, kept, names } = await computer()
  const second = devices.list()[1]!.id
  const restore = await block(join(folder, 'grants-0001.jsonl'))
  await stock.devices.start()
  await shares.change({ ...off, device })
  expect((await shares.change({ ...off, device: second })).unsaved).toBeUndefined()
  expect(await names()).toEqual([])
  await restore()
  const next = await start()
  expect([next.recognize(lost), next.recognize(kept)]).toEqual([undefined, undefined])
})

it('„Alle Geräte entfernen“, während ein Gerät entfernt wird, nimmt bei unlesbarem Journal wirklich alle', async () => {
  const { shares, stock, start, device, block, folder, lost, kept, names } = await computer()
  const restore = await block(join(folder, 'grants-0001.jsonl'))
  await stock.devices.start()
  // Es kommt, während der Abgleich des ersten Aufrufs den Bestand liest.
  const read = stock.file.read.bind(stock.file)
  let all: ReturnType<typeof shares.change> | undefined
  stock.file.read = async () => {
    stock.file.read = read
    all = shares.change({ ...off, forget: true })
    return read()
  }
  const answers = [await shares.change({ ...off, device }), await all!]
  expect(answers.map(({ unsaved }) => unsaved)).toEqual([undefined, undefined])
  expect(await names()).toEqual([])
  await restore()
  await stock.devices.check()
  for (const one of [stock.devices, await start()])
    expect([one.recognize(lost), one.recognize(kept)]).toEqual([undefined, undefined])
})

it('Fehlt die Kennung im gelesenen Bestand, bleibt er stehen, und der Entzug heißt ungespeichert', async () => {
  const { shares, stock, block, folder, path } = await computer()
  const restore = await block(join(folder, 'grants-0001.jsonl'))
  await stock.devices.start()
  const before = await readFile(path, 'utf8')
  const removed = await shares.change({ ...off, device: crypto.randomUUID() })
  expect(removed).toMatchObject({ reason: 'removal-unsaved', unsaved: 'removal-unsaved', ...unreadableJournal })
  expect(await readFile(path, 'utf8')).toBe(before)
  await restore()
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
