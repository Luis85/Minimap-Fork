/**
 * Feste Werte rund um den Erweiterungs-Host-Prozess (erweiterungen/12), für Kern, Host und Einstieg der App.
 */

/**
 * Wie der Host endet, wenn der Kern ihn wegen `slow-consumer` trennte (erweiterungen/15): Er startet neu, ohne dass es
 * als Absturz zählt. Jeder andere Code, mit dem er von selbst endet, gilt als Absturz.
 */
export const SLOW_CONSUMER_EXIT = 75

/** Der Schalter der Kommandozeile für den abgesicherten Start ohne Erweiterungen von Nutzern (Q23). */
export const SAFE_MODE_SWITCH = '--safe-mode'

/** Der Name des gebauten Einstiegs neben `out/main/index.js` (`electron.vite.config.ts`). */
export const HOST_BUNDLE = 'extension-host.js'
