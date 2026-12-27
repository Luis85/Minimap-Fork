/**
 * Die Freigabe zu `minimap serve --remote` (remote-control/85, ADR 0063). Sie bekommt die Projekte dieses Starts einmal
 * und für immer: Was später aufgeht, etwa durch ein Client-Token, gehört nicht dazu. Das gewöhnliche Remote Control aus
 * dem Fenster (`remote-control.ts`) ist davon getrennt, auch sein Gerätebestand.
 */
import type { ServedOrder, ServedProblem, ServedState } from '../../shared/agent-api/core-remote'
import type { RemoteServeReason } from '../../shared/agent-api/own-commands'
import type { AbsolutePath } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import type { Disposable } from './disposable'

interface ServedSelection {
  /** Die Ordner aus `--folder`, kanonisch und je einmal; alle sind offen. */
  projects: readonly AbsolutePath[]
  /** `--pair`: gleich eine Einladung öffnen. */
  pair: boolean
}

/** Die laufende Freigabe; der Abbau beendet sie. Bedienen kann sie nur das Terminal, das den Kern gestartet hat (146). */
export interface ServedShare extends Disposable {
  /** Nichts, sobald sie zu Ende ist. */
  state(): ServedState | undefined
  order(order: ServedOrder): Promise<ServedProblem | undefined>
  /** Meldet jede Änderung an Geräten und Rechten, sobald sie gilt. */
  watch(changed: () => void): Disposable
}

/** Beginnt die Freigabe. Lehnt sie ab, ist nichts freigegeben. */
export type ServeShare = (selection: ServedSelection) => Promise<ServedShare | Refused<RemoteServeReason>>
