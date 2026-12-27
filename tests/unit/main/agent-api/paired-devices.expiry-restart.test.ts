import { expect, it } from 'vitest'
import { DEVICE_LIFETIME_MS } from '@src/shared/agent-api/devices'
import { deviceStock, pairOne } from '@tests/support/device-stock'

it('sichert Ablauf beim Rückstellen der Uhr auch nach Ausfall beider Dateien', async () => {
  let now = 1_000
  const { devices, entries, file, breakDisk } = deviceStock({ now: () => now })
  await devices.start()
  const lost = await pairOne(devices)
  now += 100
  const kept = await pairOne(devices, 'Pixel')
  now = 1_000 + DEVICE_LIFETIME_MS
  breakDisk()
  entries.unreadable = true
  expect(devices.recognize(lost)).toBeUndefined()
  await devices.check()
  expect(devices.unsaved()).toBe('removal-unsaved')
  file.failWrites = false
  await devices.save()
  now = 1_000
  entries.unreadable = false
  breakDisk(false)
  const next = deviceStock({ now: () => now, entries, file })
  await next.devices.start()
  expect(next.devices.recognize(kept)).toBeDefined()
  expect(next.devices.recognize(lost)).toBeUndefined()
})
