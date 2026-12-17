/**
 * Port „Verbindung“ (architecture/112, ADR 0024): der Absender jeder Route.
 * Ein Fenster ist eine Verbindung; später kommen der Erweiterungs-Host und ein
 * lokaler Client dazu. Der Kern vergibt die `id`; Terminals, Abos, Vorschau,
 * der Bereich aus `scopeOf` und die Grenzen je Absender gehören einer
 * Verbindung nach dieser `id` (`page/connection-scope.ts`). Eine Hülle je
 * Aufruf ändert daran nichts.
 *
 * Was nur ein Fenster kann (Fokus, Kontextmenü, Systemdialog, Zwischenablage,
 * Browser des Studios, Terminals), nimmt `WindowConnection`: Eine Route, die
 * mehr annimmt, als sie bekommt, scheitert beim Übersetzen.
 */
import * as v from 'valibot'
import { connectionIdSchema, type ConnectionId } from '../../shared/brands'

/** Die Arten von Verbindungen (ADR 0024): heute gibt es nur Fenster. */
export type ConnectionKind = 'window' | 'extension-host' | 'local'

export interface Connection {
  readonly id: ConnectionId
  readonly kind: ConnectionKind
  /** Roh; typisiert sendet nur `publish(connection, entry, value)`. */
  send(channel: string, value: unknown): void
  /** Geschlossen: Die Verbindung bekommt nichts mehr, ihr Bereich ist zu Ende. */
  isClosed(): boolean
}

/**
 * Die Verbindung eines Fensters: seine Seite. `pageId` ist die Nummer der Seite
 * (unter Electron die von `WebContents`, unter Tauri das Label des Fensters);
 * nach ihr findet das Fenster-Register das Fenster. Der Bereich aus `scopeOf`
 * gilt für den aktuellen Seitenaufruf.
 */
export interface WindowConnection extends Connection {
  readonly kind: 'window'
  readonly pageId: number
  isCrashed(): boolean
  isLoading(): boolean
}

/** Die Kennung der Verbindung der Seite `pageId`; vergeben nur hier, im Kern. */
export function windowConnectionId(pageId: number): ConnectionId {
  return v.parse(connectionIdSchema, `window-${pageId}`)
}
