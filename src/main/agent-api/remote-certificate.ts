/**
 * Mit welchem Zertifikat Remote Control startet (agenten-zugriff/63, E188, A28). Zertifikat und Schlüssel liegen im Ordner
 * des Kontos; hier steht je Profil nur der Fingerabdruck, mit dem es zuletzt lief (Port `CertificateFile`).
 *
 * - **Bekannt:** derselbe Fingerabdruck. Der Server startet.
 * - **Erster Start:** kein Fingerabdruck, und der Bestand nennt kein Gerät. Das Zertifikat wird übernommen.
 * - **Selbst erneuert:** Minimap ersetzt gerade genau das bekannte Zertifikat. Das Journal nennt den Wechsel.
 * - **Alles andere** (ausgetauscht, der Fingerabdruck fehlt neben Geräten oder ist unlesbar, ein anderes Profil hat
 *   erneuert) startet nicht, bis der Besitzer genau diesen Fingerabdruck am Fenster bestätigt (`accept`,
 *   `devices.accept-certificate`). Die Bestätigung steht zuerst im Journal.
 *
 * Es erkennt einen Tausch, nicht das Lesen des Schlüssels; Fingerabdruck und Zertifikat liegen im selben Konto, und ein
 * Prozess dort kann beide ändern (E84, ADR 0054, „Folgen“).
 */
import type { CertificateChange } from '../../shared/agent-api/remote-certificate'
import type { CertificateFile } from '../ports/certificate-file'
import type { Logger } from '../ports/logger'
import type { CertificateTrust, PresentedCertificate } from '../ports/remote-control'
import type { GrantJournal } from './grant-journal'

const OPERATION = 'agent-api.remote-certificate'

interface CertificateParts {
  file: CertificateFile
  journal: Pick<GrantJournal, 'give'>
  /** Nennt der Bestand Geräte, oder lässt er sich nicht lesen? Gefragt gleich nach seinem Abgleich beim Einschalten. */
  devicesNamed: () => boolean
  /** Das Journal hat eine neue Zeile. */
  onRecorded: () => void
  log: Pick<Logger, 'warn' | 'error'>
}

type Known = Awaited<ReturnType<CertificateFile['read']>>

const ok = { ok: true } as const

export function createRemoteCertificate({ file, journal, devicesNamed, onRecorded, log }: CertificateParts) {
  /** Was zuletzt vorlag und auf die Bestätigung wartet; nur das lässt sich bestätigen. */
  let waiting: CertificateChange | undefined

  /** Merkt den Fingerabdruck; danach startet der Server damit ohne Frage. */
  async function remember(fingerprint: string) {
    if ('reason' in (await file.write(fingerprint))) {
      log.error(OPERATION, 'write-failed')
      return { reason: 'not-saved' } as const
    }
    waiting = undefined
    return ok
  }

  /** Erst die Zeile, dann die Datei: Scheitert die Datei, gilt der Wechsel nicht, und das nächste Einschalten fragt. */
  async function replace(kind: 'certificate-confirmed' | 'certificate-renewed', fingerprint: string) {
    if ('reason' in journal.give({ kind, fingerprint })) return { reason: 'not-recorded' } as const
    onRecorded()
    return remember(fingerprint)
  }

  function ask({ fingerprint, custom }: PresentedCertificate, known: Known) {
    waiting = { fingerprint, custom, ...('fingerprint' in known && known.fingerprint && { known: known.fingerprint }) }
    log.warn(OPERATION, {
      reason: 'changed',
      known: 'reason' in known ? known.reason : known.fingerprint !== undefined
    })
    return { reason: 'certificate-changed' } as const
  }

  const check: CertificateTrust['check'] = async (presented) => {
    const { fingerprint, replaces } = presented
    const known = await file.read()
    if ('reason' in known) return ask(presented, known)
    if (known.fingerprint === fingerprint) {
      waiting = undefined
      return ok
    }
    const isFirst = known.fingerprint === undefined && !devicesNamed()
    const isRenewal = known.fingerprint !== undefined && known.fingerprint === replaces
    if (!isFirst && !isRenewal) return ask(presented, known)
    const kept = isFirst ? await remember(fingerprint) : await replace('certificate-renewed', fingerprint)
    return 'reason' in kept ? { reason: 'certificate-not-saved' } : ok
  }

  return {
    check,

    /** Der Wechsel, auf dessen Bestätigung der Server wartet. */
    waiting: (): CertificateChange | undefined => waiting,

    /**
     * Der Besitzer übernimmt dieses Zertifikat. `not-found`: Darauf wartet nichts, etwa weil inzwischen ein anderes
     * vorlag; was er nicht gesehen hat, bestätigt er nicht.
     */
    async accept(fingerprint: string): Promise<{ ok: true } | { reason: 'not-found' | 'not-recorded' | 'not-saved' }> {
      if (waiting?.fingerprint !== fingerprint) return { reason: 'not-found' }
      return replace('certificate-confirmed', fingerprint)
    }
  }
}

export type RemoteCertificate = ReturnType<typeof createRemoteCertificate>
