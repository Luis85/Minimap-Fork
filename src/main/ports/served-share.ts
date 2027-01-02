/**
 * Remote Control am Terminal von `minimap serve --remote` (remote-control/369, ADR 0063): ein zweiter Ort, die eine
 * Freigabe des Kerns einzuschalten und zu bedienen, neben dem Dialog im Fenster. Adresse, Geräte und Rechte sind dieselben.
 */
import type { ServedOrder, ServedProblem, ServedState } from '../../shared/agent-api/core-remote'
import type { RemoteServeReason } from '../../shared/agent-api/own-commands'
import type { Refused } from '../../shared/file-problem'
import type { Disposable } from './disposable'

interface ServedStart {
  /** `--pair`: gleich eine Einladung öffnen. */
  pair: boolean
}

/**
 * Die Freigabe, solange ein Terminal sie bedient. Der Abbau nimmt nur diesen Grund weg: Ist sie auch in der App
 * eingeschaltet, läuft sie weiter. Bedienen kann sie nur das Terminal, das den Kern gestartet hat (146).
 */
export interface ServedShare extends Disposable {
  state(): ServedState
  order(order: ServedOrder): Promise<ServedProblem | undefined>
  /** Meldet jede Änderung an Freigabe, Geräten und Rechten, sobald sie gilt. */
  watch(changed: () => void): Disposable
}

/** Schaltet die Freigabe für das Terminal ein. Lehnt es ab, ist nichts freigegeben. */
export type ServeShare = (start: ServedStart) => Promise<ServedShare | Refused<RemoteServeReason>>
