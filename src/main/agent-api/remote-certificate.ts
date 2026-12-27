/**
 * Mit welchem Zertifikat Remote Control startet (agenten-zugriff/63, E188, A28). Zertifikat und Schlüssel liegen im Ordner
 * des Kontos; hier steht je Profil nur der Fingerabdruck, mit dem es zuletzt lief (Port `CertificateFile`).
 *
 * - **Bekannt:** derselbe Fingerabdruck. Der Server startet.
 * - **Erster Start:** kein Fingerabdruck, und der Bestand nennt kein Gerät. Das Zertifikat wird übernommen.
 * - **Selbst erneuert:** Minimap ersetzt gerade genau das bekannte Zertifikat. Das Journal nennt den Wechsel.
 *   Dazu zählt ein eigenes, dessen Übernahme abbrach (`pending` in der Datei).
 * - **Alles andere** (ausgetauscht, der Fingerabdruck fehlt neben Geräten oder ist unlesbar, ein anderes Profil hat
 *   erneuert) startet nicht, bis der Besitzer genau diesen Fingerabdruck am Fenster bestätigt (`accept`,
 *   `devices.accept-certificate`). Die Bestätigung steht zuerst im Journal.
 *
 * Bekannt ist nur, was im Ordner des Kontos liegt: Ein eben erzeugtes Zertifikat kündigt der Kern erst an, legt es dann ab
 * (`keep`) und merkt es zuletzt. Scheitert das Ablegen oder endet der Prozess dazwischen, gilt das bisherige weiter, und das
 * nächste Einschalten führt die Erneuerung ohne Frage zu Ende.
 *
 * Es erkennt einen Tausch, nicht das Lesen des Schlüssels; Fingerabdruck und Zertifikat liegen im selben Konto, und ein
 * Prozess dort kann beide ändern (E84, ADR 0054, „Folgen“).
 */
import type { CertificateChange } from '../../shared/agent-api/remote-certificate'
import type { CertificateFile } from '../ports/certificate-file'
import type { Logger } from '../ports/logger'
import type { CertificateTrust, PresentedCertificate } from '../ports/remote-control'
import { withCode } from '../ports/write-failure'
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

type Read = Awaited<ReturnType<CertificateFile['read']>>
type Known = Exclude<Read, { reason: string }>

const ok = { ok: true } as const

export function createRemoteCertificate({ file, journal, devicesNamed, onRecorded, log }: CertificateParts) {
  /** Was zuletzt vorlag und auf die Bestätigung wartet; nur das lässt sich bestätigen. */
  let waiting: CertificateChange | undefined

  async function write(...content: Parameters<CertificateFile['write']>) {
    const written = await file.write(...content)
    if (!('reason' in written)) return ok
    log.error(OPERATION, withCode('write-failed', written))
    return { reason: 'not-saved' } as const
  }

  /** Merkt den Fingerabdruck; danach startet der Server damit ohne Frage. Was währenddessen erst vorlag, wartet weiter. */
  async function remember(fingerprint: string) {
    const answered = waiting?.fingerprint
    const written = await write(fingerprint)
    if ('reason' in written) return written
    if (waiting?.fingerprint === answered) waiting = undefined
    return ok
  }

  /** Erst die Zeile, dann die Datei: Scheitert die Datei, gilt der Wechsel nicht, und das nächste Einschalten fragt. */
  async function replace(kind: 'certificate-confirmed' | 'certificate-renewed', fingerprint: string) {
    if ('reason' in journal.give({ kind, fingerprint })) return { reason: 'not-recorded' } as const
    onRecorded()
    return remember(fingerprint)
  }

  /** Legt ein eben erzeugtes Zertifikat ab. Scheitert es, wartet nichts: Dieses liegt nie wieder vor. */
  async function stored({ keep }: PresentedCertificate): Promise<boolean> {
    const kept = (await keep?.()) ?? ok
    if (!('reason' in kept)) return true
    waiting = undefined
    log.error(OPERATION, withCode('keep-failed', kept))
    return false
  }

  async function ask(presented: PresentedCertificate, known: Read) {
    if (!(await stored(presented))) return { reason: 'certificate' } as const
    const { fingerprint, custom } = presented
    waiting = { fingerprint, custom, ...('fingerprint' in known && known.fingerprint && { known: known.fingerprint }) }
    log.warn(OPERATION, {
      reason: 'changed',
      known: 'reason' in known ? known.reason : known.fingerprint !== undefined
    })
    return { reason: 'certificate-changed' } as const
  }

  /** Übernimmt ein Zertifikat ohne Frage: ankündigen, ablegen, merken; die Zeile im Journal steht vor dem Merken. */
  async function adopt(presented: PresentedCertificate, known: Known) {
    const { fingerprint, keep } = presented
    const isFirst = known.fingerprint === undefined
    // Bis das neue abgelegt ist, gilt, was jetzt im Ordner liegt; das kann auch das zuletzt angekündigte sein.
    const previous = isFirst ? undefined : (presented.replaces ?? known.fingerprint)
    if (keep && 'reason' in (await write(previous, fingerprint))) return { reason: 'certificate-not-saved' } as const
    if (!(await stored(presented))) return { reason: 'certificate' } as const
    const kept = isFirst ? await remember(fingerprint) : await replace('certificate-renewed', fingerprint)
    return 'reason' in kept ? ({ reason: 'certificate-not-saved' } as const) : ok
  }

  /** Ersetzt Minimap damit das bekannte Zertifikat, oder ist es das eigene, dessen Übernahme abbrach? */
  function isRenewal({ fingerprint, replaces }: PresentedCertificate, { pending, ...known }: Known): boolean {
    const isOwnBefore = replaces !== undefined && [known.fingerprint, pending].includes(replaces)
    return known.fingerprint !== undefined && (fingerprint === pending || isOwnBefore)
  }

  const check: CertificateTrust['check'] = async (presented) => {
    const known = await file.read()
    if ('reason' in known) return ask(presented, known)
    if (known.fingerprint === presented.fingerprint) {
      waiting = undefined
      return ok
    }
    const isFirst = known.fingerprint === undefined && !devicesNamed()
    return isFirst || isRenewal(presented, known) ? adopt(presented, known) : ask(presented, known)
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
