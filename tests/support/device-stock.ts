/**
 * Die gekoppelten Geräte über einem echten Journal der Erteilungen im Speicher (agenten-zugriff/59) und das echte Tor
 * davor, wie die Route eines Fensters es fragt.
 */
import { createStateSource } from '@src/main/page/state-source'
import { vi } from 'vitest'
import { createAgentApiGate, createDevices, createGrantJournal, createRemoteCertificate } from '@src/main/agent-api'
import type { Devices, RemoteCertificate } from '@src/main/agent-api'
import { deviceHandlers } from '@src/main/agent-api/devices/handlers'
import { deviceAdminOf } from '@src/main/ipc/routes/paired-devices'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { PairedDevices } from '@src/main/ports/remote-control'
import * as managing from '@src/shared/agent-api/operations/manage-paired-devices'
import { fakePage } from '@tests/fakes/connection'
import { memoryCertificateFile } from '@tests/fakes/certificate-file'
import { memoryDeviceFile } from '@tests/fakes/devices'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'

const { devicesActivity, devicesAcceptCertificate, devicesRevoke, devicesRevokeAll, devicesSetRights } = managing
export const DEVICE_OPERATIONS = [
  devicesSetRights,
  devicesRevoke,
  devicesRevokeAll,
  devicesAcceptCertificate,
  devicesActivity
] as const

/** Dieselben Dateien noch einmal geben einen Neustart. */
export function deviceStock({
  file = memoryDeviceFile(),
  entries = memoryGrantJournalFile(),
  known = memoryCertificateFile(),
  now = () => Date.now()
} = {}) {
  const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
  const journal = createGrantJournal({ file: entries, now, platform: 'posix', log })
  const devices = createDevices({ file, journal, now, log, changes: createStateSource() })
  const certificate = createRemoteCertificate({
    ...{ file: known, journal, log },
    devicesNamed: devices.named,
    onRecorded: vi.fn()
  })
  /** Die Platte ist voll oder wieder frei: Dateien und Journal lassen sich nicht schreiben. */
  const breakDisk = (broken = true) => {
    file.failWrites = broken
    known.failWrites = broken
    entries.failWrites = broken
  }
  const admin = deviceAdmin(devices, certificate)
  return { file, entries, known, journal, devices, certificate, log, breakDisk, admin }
}

/** Womit ein Fenster diese Geräte ändert und ein Zertifikat bestätigt: als `owner` am Tor, auch ohne Umgebung (Startseite). */
export function deviceAdmin(devices: Devices, remoteCertificate?: RemoteCertificate) {
  const access = {
    check: () => {
      throw new Error('Ein Fenster fragt das Register nie.')
    }
  }
  const gate = createAgentApiGate({
    operations: DEVICE_OPERATIONS,
    handlers: deviceHandlers({ devices, remoteCertificate }),
    access
  })
  const { scopeOf } = createConnectionScopes(vi.fn())
  return deviceAdminOf({ gate: gate.forWindow, registry: { environmentOf: () => null }, scopeOf })(fakePage(1))
}

/** Koppelt ein Gerät und gibt sein Token; ohne eines scheitert der Test. */
export async function pairOne(devices: PairedDevices, name = 'iPhone'): Promise<string> {
  const paired = await devices.pair(name)
  if ('reason' in paired) throw new Error(paired.reason)
  return paired.token
}
