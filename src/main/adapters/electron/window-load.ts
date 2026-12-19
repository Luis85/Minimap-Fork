/**
 * Das Laden der Seite eines Fensters (`windows.ts`). Geht das Fenster zu, solange
 * seine Seite noch lädt, etwa wenn die App gleich nach dem Start endet, lehnt
 * Electron `loadURL` mit `ERR_FAILED (-2)` ab, sobald die Seite zerstört ist. Das
 * ist gewollt und kein Fehler; jedes andere Scheitern steht im Protokoll.
 */
import type { Logger } from '../../ports/logger'

/** Die Seite des Fensters, soweit es ums Laden geht (`webContents`). */
interface LoadingPage {
  loadURL(url: string): Promise<void>
  isDestroyed(): boolean
}

/** Lädt `url` in die Seite; scheitert das Laden, steht es im Protokoll, außer die Seite ist schon fort. */
export function loadPage(page: LoadingPage, url: string, log: Pick<Logger, 'error'>): void {
  page.loadURL(url).catch((error: unknown) => {
    if (!page.isDestroyed()) log.error('Fenster laden', error)
  })
}
