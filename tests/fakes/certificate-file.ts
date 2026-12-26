/**
 * Ersatz für den Port `CertificateFile` (agenten-zugriff/63): der Fingerabdruck im Speicher. `failWrites` lässt das
 * Schreiben scheitern; `broken` und `unreadable` das Lesen, das zweite auch das Ersetzen.
 */
import type { CertificateFile } from '../../src/main/ports/certificate-file'

export interface MemoryCertificateFile extends CertificateFile {
  /** Was zuletzt geschrieben wurde; der Test ändert es wie jemand von Hand. */
  stored: string | undefined
  failWrites: boolean
  broken: boolean
  unreadable: boolean
}

export function memoryCertificateFile(stored?: string): MemoryCertificateFile {
  const file: MemoryCertificateFile = {
    ...{ stored, failWrites: false, broken: false, unreadable: false },
    async read() {
      if (file.unreadable) return { reason: 'unreadable' }
      return file.broken ? { reason: 'broken' } : { fingerprint: file.stored }
    },
    async write(fingerprint) {
      if (file.failWrites || file.unreadable) return { reason: 'write-failed' }
      file.stored = fingerprint
      file.broken = false
      return { ok: true }
    }
  }
  return file
}
