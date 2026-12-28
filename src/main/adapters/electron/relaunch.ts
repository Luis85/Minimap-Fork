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

// Electrons relaunch setzt unter Linux NoNewPrivs. Dann kann fusermount3 das
// AppImage nicht erneut einhängen. Die Shell bekommt Pfad und Argumente einzeln.
// Nach höchstens 300 Versuchen aufgeben, ohne ein zweites Profil zu öffnen.
const afterExit = `
  tries=300
  while kill -0 "$1" 2>/dev/null; do
    [ "$tries" -gt 0 ] || exit 1
    tries=$((tries - 1))
    /bin/sleep 0.1 || exit 1
  done
  shift
  exec "$@"
`

export function relaunchApp(safeMode: boolean, platform: PlatformId): void {
  // Beim Ende der ersten Instanz verschwindet das eingehängte Programm. Nur das eigene AppImage wieder öffnen.
  const image = process.env['APPIMAGE']
  const execPath =
    platform === 'linux' && image && isAbsolute(image) && ownAppImage(process.env['APPDIR'], process.execPath)
      ? image
      : undefined
  const args = relaunchArgs(process.argv, safeMode)
  if (!execPath) return app.relaunch({ args })
  // Erst quit steht endgültig fest. Auch die Sperre des alten Profils endet vor dem Start.
  app.once('quit', () => {
    const env = { ...process.env }
    delete env['APPDIR']
    delete env['ARGV0']
    delete env['OWD']
    const child = spawn('/bin/sh', ['-c', afterExit, 'sh', String(process.pid), execPath, ...args], {
      cwd: dirname(execPath),
      detached: true,
      stdio: 'ignore',
      env
    })
    child.once('error', () => process.emitWarning('AppImage restart failed'))
    child.unref()
  })
}
