/**
 * Neu starten mit oder ohne Erweiterungen von Nutzern (erweiterungen/12, Q23): erst am Ende des normalen Ablaufs.
 */
import { spawn } from 'node:child_process'
import { dirname, isAbsolute } from 'node:path'
import { ownAppImage } from '../electron-updater'
import type { PlatformId } from '../../ports/host-platform'
import { app } from 'electron'
import { SAFE_MODE_SWITCH } from '../../../shared/extension-api/host-process'

/** Die Argumente des neuen Starts: dieselben, mit oder ohne den Schalter für den abgesicherten Start. */
export function relaunchArgs(argv: readonly string[], safeMode: boolean): string[] {
  const kept = argv.slice(1).filter((arg) => arg !== SAFE_MODE_SWITCH)
  return safeMode ? [...kept, SAFE_MODE_SWITCH] : kept
}

export function relaunchApp(safeMode: boolean, platform: PlatformId): void {
  // Beim Ende der ersten Instanz verschwindet das eingehängte Programm. Nur das eigene AppImage wieder öffnen.
  const image = process.env['APPIMAGE']
  const execPath =
    platform === 'linux' && image && isAbsolute(image) && ownAppImage(process.env['APPDIR'], process.execPath)
      ? image
      : undefined
  const args = relaunchArgs(process.argv, safeMode)
  if (!execPath) return app.relaunch({ args })
  // Der Electron-Helfer liegt im verschwindenden Mount. Beim endgültigen Beenden
  // die Profilsperre freigeben und die eigenständige Datei direkt starten.
  app.once('quit', () => {
    app.releaseSingleInstanceLock()
    const child = spawn(execPath, args, { cwd: dirname(execPath), detached: true, stdio: 'ignore' })
    child.once('error', () => process.emitWarning('AppImage restart failed'))
    child.unref()
  })
}
