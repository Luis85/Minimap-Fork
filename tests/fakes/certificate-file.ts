/**
 * Ersatz für den Port `CertificateFile` (agenten-zugriff/63): der Fingerabdruck im Speicher. `failWrites` lässt das
 * Schreiben scheitern; `broken` und `unreadable` das Lesen, das zweite auch das Ersetzen.
 */
import type { CertificateFile } from '../../src/main/ports/certificate-file'

export interface MemoryCertificateFile extends CertificateFile {
  /** Was zuletzt geschrieben wurde; der Test ändert es wie jemand von Hand. */
  stored: string | undefined
  /** Das angekündigte eigene Zertifikat. */
  pending: string | undefined
  failWrites: boolean
  broken: boolean
  unreadable: boolean
}

export function memoryCertificateFile(stored?: string): MemoryCertificateFile {
  const file: MemoryCertificateFile = {
    ...{ stored, pending: undefined, failWrites: false, broken: false, unreadable: false },
    async read() {
      if (file.unreadable) return { reason: 'unreadable' }
      if (file.broken) return { reason: 'broken' }
      return { fingerprint: file.stored, ...(file.pending !== undefined && { pending: file.pending }) }
    },
    async write(fingerprint, pending) {
      if (file.failWrites || file.unreadable) return { reason: 'write-failed', code: 'ENOSPC' }
      file.stored = fingerprint
      file.pending = pending
      file.broken = false
      return { ok: true }
    }
  }
  return file
}
