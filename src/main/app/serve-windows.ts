/**
 * Was zu Fenstern gehört und im Kern ohne Fenster (`minimap serve`) erst mit dem ersten entsteht (agenten-zugriff/33):
 * der eine Tray der App (ADR 0025; vorher öffnete sein Klick ein Fenster, das niemand wollte) und unter macOS das Symbol
 * im Dock. Der Tray bleibt danach stehen, das Symbol geht mit dem letzten Fenster.
 */
import type { AppShell } from '../ports/app-shell'

interface WindowSurroundings {
  /** Gleich geht ein Fenster auf. */
  opening(): void
  /** Das letzte Fenster ist zu; der Kern läuft weiter. */
  allClosed(): void
}

export function windowSurroundings(shell: Pick<AppShell, 'showInDock'>, startTray: () => void): WindowSurroundings {
  let trayStarted = false
  return {
    opening() {
      shell.showInDock(true)
      if (trayStarted) return
      trayStarted = true
      startTray()
    },
    allClosed: () => shell.showInDock(false)
  }
}
