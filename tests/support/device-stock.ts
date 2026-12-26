/**
 * Die gekoppelten Geräte über einem echten Journal der Erteilungen im Speicher (agenten-zugriff/59) und das echte Tor
 * davor, wie die Route eines Fensters es fragt.
 */
import { vi } from 'vitest'
import { createAgentApiGate, createDevices, createGrantJournal } from '@src/main/agent-api'
import { deviceHandlers } from '@src/main/agent-api/devices/handlers'
import { deviceAdminOf } from '@src/main/ipc/routes/paired-devices'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { PairedDevices } from '@src/main/ports/remote-control'
import * as managing from '@src/shared/agent-api/operations/manage-paired-devices'
import { fakePage } from '@tests/fakes/connection'
import { memoryDeviceFile } from '@tests/fakes/devices'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'

const { devicesRevoke, devicesRevokeAll, devicesSetRights } = managing
export const DEVICE_OPERATIONS = [devicesSetRights, devicesRevoke, devicesRevokeAll] as const

/** Dieselben Dateien noch einmal geben einen Neustart. */
export function deviceStock({
  file = memoryDeviceFile(),
  entries = memoryGrantJournalFile(),
  now = () => Date.now()
} = {}) {
  const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
  const journal = createGrantJournal({ file: entries, now, platform: 'posix', log })
  const devices = createDevices({ file, journal, now, log })
  /** Die Platte ist voll oder wieder frei: Datei und Journal lassen sich nicht schreiben. */
  const breakDisk = (broken = true) => {
    file.failWrites = broken
    entries.failWrites = broken
  }
  return { file, entries, journal, devices, log, breakDisk, admin: deviceAdmin(devices) }
}

/** Womit ein Fenster diese Geräte ändert: als `owner` am Tor, auch ohne Umgebung (Startseite). */
export function deviceAdmin(devices: ReturnType<typeof createDevices>) {
  const access = {
    check: () => {
      throw new Error('Ein Fenster fragt das Register nie.')
    }
  }
  const gate = createAgentApiGate({ operations: DEVICE_OPERATIONS, handlers: deviceHandlers({ devices }), access })
  const { scopeOf } = createConnectionScopes(vi.fn())
  return deviceAdminOf({ gate: gate.forWindow, registry: { environmentOf: () => null }, scopeOf })(fakePage(1))
}

/** Koppelt ein Gerät und gibt sein Token; ohne eines scheitert der Test. */
export async function pairOne(devices: PairedDevices, name = 'iPhone'): Promise<string> {
  const paired = await devices.pair(name)
  if ('reason' in paired) throw new Error(paired.reason)
  return paired.token
}
