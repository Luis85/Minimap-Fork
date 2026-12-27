/**
 * Die Kopplung von `minimap serve --remote` (remote-control/85, 147): eigener Bestand, eigenes Journal und eigenes
 * Zertifikat, getrennt von denen der App. Ein in der App gekoppeltes Gerät gilt am Server nicht und umgekehrt; auch „Alle
 * Geräte entfernen“ nimmt nur die eigenen. Bedienen kann sie nur das Terminal, das den Kern gestartet hat (146): Für es
 * gibt es kein Fenster und darum keine Operation am Tor.
 */
import { createDevices, createGrantJournal, createRemoteCertificate, type Devices } from '../agent-api'
import type { CertificateFile } from '../ports/certificate-file'
import type { DeviceFile } from '../ports/devices'
import type { GrantJournalFile } from '../ports/grant-journal'
import type { Logger } from '../ports/logger'
import type { PairedDevices } from '../ports/remote-control'
import type { DeviceAdmin } from '../remote-control'
import type { PathPlatform } from '../../shared/path-containment'

/** Die drei Dateien im Ordner des Servers. */
export interface ServedPairingFiles {
  devices: DeviceFile
  journal: GrantJournalFile
  certificate: CertificateFile
}

interface ServedPairingParts extends Pick<Parameters<typeof createDevices>[0], 'changes'> {
  platform: PathPlatform
  now: () => number
  log: Pick<Logger, 'warn' | 'error'>
}

const done = { ok: true, value: {} } as const
const answered = <R extends { reason: string }>(result: { ok: true } | R) => ('reason' in result ? result : done)

export function createServedPairing(files: ServedPairingFiles, { platform, now, log, changes }: ServedPairingParts) {
  const journal = createGrantJournal({ file: files.journal, now, platform, log })
  const devices = createDevices({ file: files.devices, journal, now, log, changes })
  void devices.start()
  const certificate = createRemoteCertificate({
    ...{ file: files.certificate, journal, log },
    devicesNamed: devices.named,
    onRecorded() {}
  })
  const admin: DeviceAdmin = {
    async setRights({ device, control, start }) {
      const rights = { ...(control !== undefined && { control }), ...(start !== undefined && { start }) }
      return answered(await devices.setRights(device, rights))
    },
    revoke: async (device) => answered(await devices.revoke(device)),
    revokeAll: async () => answered(await devices.revokeAll()),
    acceptCertificate: async (fingerprint) => answered(await certificate.accept(fingerprint))
  }
  return { devices, certificate, admin }
}
export type ServedPairing = ReturnType<typeof createServedPairing>

/**
 * Wen das Tor erkennt: die Geräte der App und die des Servers. Welche davon eine Freigabe annimmt, entscheidet sie an
 * ihrem eigenen Bestand; ein Token steht nur in einem.
 */
export function eitherStock(
  app: Devices | undefined,
  served: Devices | undefined
): Pick<PairedDevices, 'recognize' | 'onChange'> | undefined {
  if (!app || !served) return app ?? served
  return {
    recognize: (token) => app.recognize(token) ?? served.recognize(token),
    onChange(listener) {
      const stops = [app.onChange(listener), served.onChange(listener)]
      return () => {
        for (const stop of stops) stop()
      }
    }
  }
}
