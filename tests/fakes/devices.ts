/**
 * Ersatz für den Port `DeviceFile` (agenten-zugriff/59): die Liste im Speicher, kopiert wie beim Schreiben einer Datei.
 * `failWrites` lässt das Schreiben scheitern, `unreadable` das Lesen; `held` hält das nächste Schreiben auf, bis es erfüllt
 * ist. `old` ist der Bestand von vor dem Umzug, wie `moveOld` ihn meldet.
 */
import type { DeviceFile, OldDevices, StoredDevice } from '../../src/main/ports/devices'

export interface MemoryDeviceFile extends DeviceFile {
  /** Was zuletzt geschrieben wurde; der Test trägt hier ein, was jemand von Hand in die Datei schreibt. */
  stored: StoredDevice[]
  failWrites: boolean
  /** Kaputt: kein Lesen, aber das nächste Schreiben ersetzt sie. */
  broken: boolean
  /** Nicht zu lesen; dann ersetzt sie auch nichts. */
  unreadable: boolean
  held: Promise<void> | undefined
  old: OldDevices
}

export function memoryDeviceFile(initial: readonly StoredDevice[] = []): MemoryDeviceFile {
  const file: MemoryDeviceFile = {
    stored: structuredClone([...initial]),
    failWrites: false,
    ...{ broken: false, unreadable: false },
    held: undefined,
    old: 'none',
    async read() {
      if (file.unreadable) return { reason: 'unreadable' }
      return file.broken ? { reason: 'broken' } : structuredClone(file.stored)
    },
    async write(entries) {
      await file.held
      if (file.failWrites || file.unreadable) return { reason: 'write-failed', code: 'ENOSPC' }
      file.stored = structuredClone([...entries])
      file.broken = false
      return { ok: true }
    },
    moveOld: async () => file.old
  }
  return file
}
