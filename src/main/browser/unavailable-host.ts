/**
 * Der Browser-Host, bis Ticket 10 den Electron-Adapter baut: Jeder Tab wird mit
 * `capability-unavailable` abgewiesen, nichts bleibt offen.
 */
import type { BrowserHost } from '../ports/browser-host'

export function unavailableBrowserHost(): BrowserHost {
  const unavailable = () => Promise.resolve({ reason: 'capability-unavailable' as const })
  return {
    open: unavailable,
    navigate: unavailable,
    place: () => {},
    freeze: unavailable,
    hide: () => {},
    thaw: () => {},
    hitTest: unavailable,
    describe: unavailable,
    capture: unavailable,
    focusHost: () => {},
    close: () => Promise.resolve(),
    closeScope: () => Promise.resolve(),
    on: () => ({ dispose: () => {} })
  }
}
