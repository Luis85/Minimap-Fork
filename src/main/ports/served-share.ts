/**
 * Die Freigabe zu `minimap serve --remote` (remote-control/85, ADR 0063). Sie bekommt die Projekte dieses Starts einmal
 * und für immer: Was später aufgeht, etwa durch ein Client-Token, gehört nicht dazu. Das gewöhnliche Remote Control aus
 * dem Fenster (`remote-control.ts`) ist davon getrennt.
 */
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

/** Beginnt die Freigabe. Lehnt sie ab, ist nichts freigegeben; der Abbau beendet sie. */
export type ServeShare = (selection: ServedSelection) => Promise<Disposable | Refused<RemoteServeReason>>
