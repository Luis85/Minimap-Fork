/**
 * Das Laden der Oberfläche eines Fensters (testarchitektur/81). Schließt das Fenster, bevor `loadURL` fertig ist,
 * lehnt Chromium das Laden ab (`ERR_FAILED`, `ERR_ABORTED`): Das ist kein Fehler, nur eine Zeile `info`. Sonst landete
 * er verspätet im Protokoll, etwa beim Beenden der App, und die Prüfung unerwarteter Fehler der E2E schlug in einem
 * unbeteiligten Fall an. Ein Scheitern bei offenem Fenster bleibt ein Fehler.
 */
import type { Logger } from '../../ports/logger'

/** Wie `BrowserWindow`, soweit das Laden es braucht. */
interface LoadingWindow {
  isDestroyed(): boolean
  once(event: 'close', listener: () => void): unknown
}

export function watchLoad(loaded: Promise<unknown>, window: LoadingWindow, log: Pick<Logger, 'error' | 'info'>): void {
  let closing = false
  window.once('close', () => (closing = true))
  loaded.catch((error: unknown) => {
    if (closing || window.isDestroyed()) log.info('Fenster laden abgebrochen', { reason: 'Fenster geschlossen' })
    else log.error('Fenster laden', error)
  })
}
