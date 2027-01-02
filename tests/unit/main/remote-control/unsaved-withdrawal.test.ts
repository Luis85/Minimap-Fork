// Ein Entzug, der sich nicht speichern lässt (agenten-zugriff/58, TUEREN-1; /59): Der Hauptprozess nennt ihn in jeder
// Antwort, auch ohne laufende Freigabe, bis er im Journal oder in der Datei steht. Server und Kopplung sind echt, Journal
// und Datei liegen im Speicher und lassen sich nicht schreiben.
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { request } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { serveRemote } from '@src/main/adapters/remote-control'
import { identity } from '@src/main/adapters/remote-control/identity'
import { shareable } from './computer'

let folder: string
const cleanups: (() => unknown)[] = []
beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'minimap-unsaved-'))
  await mkdir(join(folder, 'phone', 'assets'), { recursive: true })
  await writeFile(join(folder, 'phone', 'index.html'), '<html></html>')
  await writeFile(join(folder, 'phone', 'assets', 'index.js'), 'export {}')
})
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
  await rm(folder, { recursive: true, force: true })
})

/** Ein Rechner, dessen Freigabe läuft, mit so vielen gekoppelten Geräten; `ids` sind ihre Kennungen. */
async function sharing(phones: number) {
  const { shares, host, stock } = shareable()
  /** Die Kennungen der Geräte in der Datei. */
  const stored = () => stock.file.stored.map(({ id }) => id)
  const place = { pageRoot: join(folder, 'phone'), folder, addresses: ['127.0.0.1'], port: 0 }
  host.mockImplementation((chat, devices, certificate, log) =>
    serveRemote({ chat, devices, certificate, log }, () => Buffer.of(), 'linux', place)
  )
  cleanups.push(() => shares.dispose())
  const inspect = () => shares.change({ enabled: true, inspect: true })
  const devices = async () => {
    return (await inspect()).devices ?? []
  }
  /** Koppelt über den Server wie ein Handy; zurück kommt der Status. */
  async function pair() {
    const reply = await shares.change({ enabled: true, invite: true })
    if (!('url' in reply)) throw Error(reply.reason)
    const { url, code } = reply
    const ca = (await identity(folder, ['127.0.0.1']))?.cert
    return new Promise<number | undefined>((resolve) => {
      const headers = { Origin: url, Authorization: 'Bearer ' + code }
      const sent = request(url + '/pair', { method: 'POST', ca, headers, agent: false }, (response) => {
        response.resume()
        resolve(response.statusCode)
      })
      sent.on('error', () => resolve(undefined))
      sent.end()
    })
  }
  expect(await shares.change({ enabled: true })).toHaveProperty('url')
  for (let i = 0; i < phones; i++) expect(await pair()).toBe(200)
  const ids = (await devices()).map(({ id }) => id)
  expect(ids).toHaveLength(phones)
  return { shares, host, stock, stored, inspect, devices, pair, ids: ids as [string, ...string[]] }
}

const start = { enabled: true }
const stop = { enabled: false }
const forget = { enabled: false, forget: true }
const removal = { unsaved: 'removal-unsaved' }

describe('Alle Geräte entfernt und beendet, ungespeichert', () => {
  it('steht in jeder Antwort bei ausgeschalteter Freigabe, bis das Einschalten ihn nachholt', async () => {
    const { shares, inspect, devices, ids, stock, stored } = await sharing(1)
    stock.breakDisk()
    expect(await shares.change(forget)).toEqual({ reason: 'removal-unsaved', ...removal })
    // Jedes Fenster fragt so; keines braucht dafür ein eigenes Gedächtnis.
    expect(await inspect()).toEqual({ reason: 'off', ...removal })
    expect(await shares.change(stop)).toEqual({ reason: 'off', ...removal })
    expect(stored()).toEqual(ids)
    stock.breakDisk(false)
    expect((await shares.change(start)).unsaved).toBeUndefined()
    expect((await inspect()).unsaved).toBeUndefined()
    expect(await devices()).toEqual([])
    expect(stored()).toEqual([])
  })

  it('bleibt genannt, wenn auch das Nachholen beim Einschalten scheitert', async () => {
    const { shares, inspect, devices, ids, stock, stored } = await sharing(1)
    stock.breakDisk()
    await shares.change(forget)
    const again = await shares.change(start)
    expect(again).toMatchObject({ url: expect.any(String), ...removal })
    expect(await inspect()).toMatchObject(removal)
    expect(await devices()).toEqual([])
    expect(stored()).toEqual(ids)
    expect(await shares.change(stop)).toEqual({ reason: 'off', ...removal })
  })

  it('bleibt genannt, wenn die Freigabe gar nicht beginnt', async () => {
    const { shares, host, stock } = await sharing(1)
    stock.breakDisk()
    await shares.change(forget)
    host.mockResolvedValueOnce({ reason: 'network' })
    expect(await shares.change(start)).toEqual({ reason: 'network', ...removal })
  })

  it('speichert „Erneut versuchen“ auch bei ausgeschalteter Freigabe, ohne sie zu beginnen', async () => {
    const { shares, host, inspect, ids, stock, stored } = await sharing(1)
    stock.breakDisk()
    await shares.change(forget)
    expect(await shares.change({ enabled: false, save: true })).toEqual({ reason: 'off', ...removal })
    expect(stored()).toEqual(ids)
    stock.breakDisk(false)
    expect(await shares.change({ enabled: false, save: true })).toEqual({ reason: 'off' })
    expect(await inspect()).toEqual({ reason: 'off' })
    expect(stored()).toEqual([])
    expect(host).toHaveBeenCalledOnce()
  })
})

describe('Ein Entzug bei laufender Freigabe, ungespeichert', () => {
  it('nennt ein entferntes Gerät und ein entzogenes Recht mit ihrem Grund, auch nach Aus und Ein', async () => {
    const { shares, inspect, devices, ids, stock, stored } = await sharing(2)
    const [device, other] = ids
    await shares.change({ enabled: true, device: other, control: true })
    stock.breakDisk()
    const right = { unsaved: 'right-unsaved' }
    expect(await shares.change({ enabled: true, device: other, control: false })).toMatchObject({
      reason: 'right-unsaved',
      ...right
    })
    expect(await inspect()).toMatchObject({ url: expect.any(String), ...right })
    expect(await shares.change({ enabled: true, device })).toMatchObject(removal)
    // Ein weiterer Rechteentzug macht aus dem entfernten Gerät keinen geringeren Hinweis.
    expect(await shares.change({ enabled: true, device: other, start: false })).toMatchObject(removal)
    expect(await shares.change({ enabled: true, device: other, start: true })).toMatchObject({
      reason: 'right-not-granted',
      ...removal
    })
    expect(await shares.change({ enabled: true, invite: true })).toMatchObject(removal)
    expect(await shares.change(stop)).toMatchObject({ reason: 'off', ...removal })
    expect(await shares.change(start)).toMatchObject(removal)
    expect(await devices()).toMatchObject([{ id: other, control: false }])
    expect(stored()).toEqual(ids)
  })

  it('speichert „Erneut versuchen“ den Entzug und lässt inzwischen gekoppelte Geräte stehen', async () => {
    const { shares, inspect, devices, pair, ids, stock, stored } = await sharing(1)
    stock.breakDisk()
    await shares.change(forget)
    await shares.change(start)
    stock.breakDisk(false)
    expect(await pair()).toBe(200)
    // Die Kopplung hat den ganzen Bestand gespeichert, also auch den Entzug.
    expect((await inspect()).unsaved).toBeUndefined()
    const [fresh] = await devices()
    // Ein Dialog, der das noch nicht weiß, versucht es trotzdem.
    expect((await shares.change({ enabled: true, save: true })).unsaved).toBeUndefined()
    expect(await devices()).toEqual([fresh])
    expect(stored()).toEqual([fresh!.id])
    expect(ids).not.toContain(fresh!.id)
  })

  it('nennt den Entzug weiter, wenn eine neue Kopplung ihn nicht mitspeichern konnte', async () => {
    const { shares, inspect, pair, ids, stock, stored } = await sharing(2)
    stock.breakDisk()
    await shares.change({ enabled: true, device: ids[0] })
    expect(await pair()).toBeUndefined()
    expect(await inspect()).toMatchObject(removal)
    stock.breakDisk(false)
    expect(await shares.change({ enabled: true, save: true })).toHaveProperty('url')
    expect((await inspect()).unsaved).toBeUndefined()
    expect(stored()).toEqual([ids[1]])
  })

  for (const broken of [true, false])
    it(`nennt einen Entzug ohne Zeile im Journal, während die Datei geschrieben wird, was ${broken ? 'scheitert' : 'gelingt'}`, async () => {
      const { shares, inspect, devices, ids, stock, stored } = await sharing(2)
      const [device, other] = ids
      let release!: () => void
      stock.entries.failWrites = true
      stock.file.held = new Promise((resolve) => (release = resolve))
      const removing = shares.change({ enabled: true, device })
      // Noch steht das Gerät in beidem; endete Minimap jetzt, käme es zurück.
      await expect.poll(inspect).toMatchObject(removal)
      expect(await devices()).toMatchObject([{ id: other }])
      stock.file.failWrites = broken
      release()
      await removing
      expect((await inspect()).unsaved).toBe(broken ? 'removal-unsaved' : undefined)
      expect(stored()).toEqual(broken ? ids : [other])
    })

  it('nennt nichts, wenn nur die Datei nicht zu schreiben ist: Die Zeile im Journal gilt beim nächsten Start', async () => {
    const { shares, stock, stored, ids } = await sharing(1)
    stock.file.failWrites = true
    expect((await shares.change({ enabled: true, device: ids[0] })).unsaved).toBeUndefined()
    expect(stored()).toEqual(ids)
  })
})
