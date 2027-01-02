/** Mit welchem Zertifikat der Server startet: vorzeigen, was im Ordner liegt, und den Kern entscheiden lassen (agenten-zugriff/63). */
import type { CertificateTrust } from '../../ports/remote-control'
import { identity } from './identity'

/**
 * Das Zertifikat, wenn der Kern den Start damit erlaubt. Ein neues legt der Kern über `keep` ab, auch wenn es auf die
 * Bestätigung wartet: Sonst läge beim nächsten Einschalten wieder ein anderes vor.
 */
async function approved(trust: CertificateTrust, folder: string, ips: string[]) {
  const presented = await identity(folder, ips)
  if (!presented) return { reason: 'certificate' } as const
  const { fingerprint, custom, replaces, keep } = presented
  const answer = await trust.check({
    ...{ fingerprint, custom },
    ...(replaces !== undefined && { replaces }),
    ...(keep && { keep })
  })
  return 'reason' in answer ? answer : presented
}

/** Die letzte Prüfung eines Zertifikats; siehe `inTurn`. */
let lastCheck: Promise<unknown> = Promise.resolve()

/**
 * Nacheinander: Wer aus- und gleich wieder einschaltet, hat zwei Starts zugleich. Erzeugten beide ein Zertifikat, läge am
 * Ende das eine im Ordner und das andere wäre bekannt.
 */
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const turn = lastCheck.then(work)
  lastCheck = turn.catch(() => undefined)
  return turn
}

export const approvedIdentity = (trust: CertificateTrust, folder: string, ips: string[]) =>
  inTurn(() => approved(trust, folder, ips))
