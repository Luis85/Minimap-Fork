/**
 * Neu starten mit oder ohne Erweiterungen von Nutzern (erweiterungen/12, Q23): erst am Ende des normalen Ablaufs.
 */
import { spawn } from 'node:child_process'
import { readlinkSync } from 'node:fs'
import { dirname, isAbsolute, join, posix } from 'node:path'
import { electronAppShell } from './app-shell'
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
const afterExit = String.raw`
  # Die geerbte Leitung der alten AppImage-Laufzeit hält sonst deren Mount offen.
  for path in /proc/$$/fd/*; do
    [[ $path =~ /([0-9]+)$ ]] || continue
    fd=$((BASH_REMATCH[1]))
    if (( fd > 2 )); then exec {fd}>&-; fi
  done
  running() {
    [ -n "$1" ] && kill -0 "$1" 2>/dev/null || return 1
    ! grep -q '^State:[[:space:]]*Z' "/proc/$1/status" 2>/dev/null
  }
  tries=$4
  while running "$1" || running "$2"; do
    if [ "$tries" -le 0 ]; then
      printf '{"at":"%s","level":"error","operation":"app.relaunch","reason":"timeout"}\n' "$(date -u +%FT%T.%3NZ)" >> "$3"
      exit 1
    fi
    tries=$((tries - 1))
    sleep 0.1 || exit 1
  done
  shift 4
  exec "$@"
`

export function relaunchApp(safeMode: boolean, platform: PlatformId, replacement?: string): void {
  // Beim Ende der ersten Instanz verschwindet das eingehängte Programm. Nur das eigene AppImage wieder öffnen.
  const image = process.env['APPIMAGE']
  const execPath =
    platform === 'linux' && image && isAbsolute(image) && ownAppImage(process.env['APPDIR'], process.execPath)
      ? image
      : undefined
  const args = relaunchArgs(process.argv, safeMode)
  if (!execPath) return app.relaunch({ args })
  scheduleAppImageRestart(replacement ?? execPath, args)
}

// Im Entpackmodus kann die alte Laufzeit nach dem Ende von Electron den gemeinsamen
// Ordner noch löschen. Nur auf diese Laufzeit warten, nicht auf den Ordner selbst.
function extractionParent(): string {
  const pid = process.ppid
  const image = process.env['APPIMAGE']
  if (!image) return ''
  try {
    const parent = readlinkSync(`/proc/${pid}/exe`)
    return parent === image || parent === image + ' (deleted)' ? String(pid) : ''
  } catch {
    return ''
  }
}

function restartEnvironment() {
  const env = { ...process.env }
  const mount = env['APPDIR']
  delete env['APPDIR']
  delete env['ARGV0']
  delete env['OWD']
  if (!mount) return env
  for (const key of ['PATH', 'LD_LIBRARY_PATH', 'XDG_DATA_DIRS', 'GSETTINGS_SCHEMA_DIR']) {
    const value = env[key]
    if (!value) continue
    const kept = value.split(':').filter((path) => {
      if (!posix.isAbsolute(path)) return true
      const relative = posix.relative(mount, path)
      return relative === '..' || relative.startsWith('../')
    })
    if (kept.length) env[key] = [...new Set(kept)].join(':')
    else delete env[key]
  }
  return env
}

// Erst quit steht endgültig fest. Auch die Sperre des alten Profils endet vor dem Start.
export function scheduleAppImageRestart(image: string, args: string[] = []): void {
  app.once('quit', () => {
    const log = join(electronAppShell.info().logs, 'main.log')
    const parent = extractionParent()
    const env = restartEnvironment()
    // Die Laufzeit kann --appimage-extract-and-run schon vor Electron aus den Argumenten
    // nehmen. Dann verrät nur noch der wartende AppImage-Elternprozess den Entpackmodus.
    const extract = '--appimage-extract-and-run'
    if (parent || process.argv.includes(extract) || args.includes(extract)) env['APPIMAGE_EXTRACT_AND_RUN'] = '1'
    const command = [
      'bash',
      '-c',
      afterExit,
      'bash',
      String(process.pid),
      parent,
      log,
      '300',
      image,
      ...args.filter((arg) => arg !== extract)
    ]
    const child = spawn('/usr/bin/env', command, {
      cwd: dirname(image),
      detached: true,
      stdio: 'ignore',
      env
    })
    child.once('error', () => process.emitWarning('AppImage restart failed'))
    child.unref()
  })
}
