/**
 * Der Mensch am Terminal ändert Geräte ohne den Umweg über das Tor (remote-control/369). Hier steht, dass dabei dasselbe
 * geschieht wie am Fenster: dieselbe Antwort, dieselben Zeilen im Journal, und der Entzug gilt sofort.
 */
import { expect, it, vi } from 'vitest'
import { terminalDeviceAdmin } from '@src/main/ipc/routes/paired-devices'
import { fingerprintOf } from '@tests/devices/certificate-conformance'
import { deviceStock, pairOne } from '@tests/support/device-stock'

async function changed(place: 'Fenster' | 'Terminal', broken: boolean) {
  const stock = deviceStock({ now: () => 1_000 })
  const { devices, certificate, entries, file } = stock
  await devices.start()
  const tokens = [await pairOne(devices), await pairOne(devices, 'Pixel'), await pairOne(devices, 'Tablet')]
  const [first, second] = devices.list()
  const admin = place === 'Fenster' ? stock.admin : terminalDeviceAdmin({ devices, remoteCertificate: certificate })!
  const heard = vi.fn()
  devices.onChange(heard)
  /** Was jeder Zugang jetzt darf; offene Verbindungen und wartende Nachrichten fragen genau das. */
  const now = () =>
    tokens.map((token) => {
      const known = devices.recognize(token)
      return known && { control: known.control, start: known.start }
    })
  const steps: unknown[] = []
  const step = async (answer: Promise<unknown>) => steps.push([await answer, now(), heard.mock.calls.length > 0])
  await step(admin.setRights({ device: first!.id, control: true, start: true }))
  if (broken) stock.breakDisk()
  await step(admin.setRights({ device: first!.id, control: false }))
  await step(admin.revoke(second!.id))
  await step(admin.revoke(second!.id))
  await step(admin.setRights({ device: crypto.randomUUID(), control: true }))
  await step(admin.revokeAll())
  await step(admin.acceptCertificate(fingerprintOf('AA')))
  // Kennung und Hash sind je Bestand andere; welche Zeile zu welchem Gerät gehört, bleibt.
  const names = new Map(tokens.map((_, at) => [[first, second][at]?.id, `Gerät ${at + 1}`]))
  const lines = entries.entries.map((entry) => ({
    kind: entry.kind,
    device: 'device' in entry ? (names.get(entry.device) ?? 'Gerät 3') : undefined
  }))
  return { steps, lines, stored: file.stored.length }
}

it.each([
  ['', false],
  [', auch bei voller Platte', true]
])('ändert am Terminal Geräte wie am Fenster%s', async (_name, broken) => {
  const atWindow = await changed('Fenster', broken)
  expect(await changed('Terminal', broken)).toEqual(atWindow)
  // Gleich heißt nicht: nirgends geschieht etwas.
  const rights = { control: true, start: true }
  const none = { control: false, start: false }
  expect(atWindow.steps.slice(0, 3).map((step) => (step as unknown[])[1])).toEqual([
    [rights, none, none],
    [{ control: false, start: true }, none, none],
    [{ control: false, start: true }, undefined, none]
  ])
  expect(atWindow.lines.some(({ kind }) => kind === 'device-removed')).toBe(!broken)
})
