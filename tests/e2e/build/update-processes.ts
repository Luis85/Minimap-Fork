/** Nur im Real-Bau für Windows. Die Probe hält will-quit bis zum Ende beider Aufnahmen offen. */
import { app } from 'electron'
import { execFile } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { ownUpdateProcesses } from '../../../src/main/adapters/electron/update-processes'
import { windowsProcesses } from '../../../src/main/adapters/electron-updater/windows-processes'

/** Unabhängig vom Filter des Updaters belegen, ob der eigene Absturzmelder tatsächlich noch läuft.
 * Keine Befehlszeilen oder Pfade in das Testergebnis übernehmen. */
async function crashpad() {
  const script = `
$ErrorActionPreference = 'Stop'
$ids = @(Get-CimInstance Win32_Process -Filter "ParentProcessId = ${process.pid}" |
  Where-Object { $_.ExecutablePath -eq $env:PROBE_EXE -and $_.CommandLine -match '--type=crashpad-handler' } |
  Select-Object -ExpandProperty ProcessId)
ConvertTo-Json -Compress -InputObject $ids`
  const { stdout } = await promisify(execFile)(
    join(process.env['SystemRoot'] || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-Command', script],
    {
      env: { ...process.env, PROBE_EXE: process.execPath },
      windowsHide: true,
      timeout: 15_000
    }
  )
  return JSON.parse(stdout) as unknown
}

async function measure() {
  const metrics = ownUpdateProcesses()
  let error: string | undefined
  let nullCommandLine = false
  const [foreign, handlers] = await Promise.all([
    windowsProcesses(
      ownUpdateProcesses,
      (reason) => {
        error = reason
      },
      () => {
        nullCommandLine = true
      }
    ),
    crashpad()
  ])
  return { pid: process.pid, metrics, handlers, foreign, nullCommandLine, error }
}

if (
  process.platform === 'win32' &&
  process.argv.includes('--measure-update-processes') &&
  !process.argv.includes('--measure-update-logoff')
) {
  let phase: 'idle' | 'running' | 'done' = 'idle'
  app.on('will-quit', (event) => {
    if (phase === 'done') return
    event.preventDefault()
    if (phase === 'running') return
    phase = 'running'
    void measure()
      .catch((error: unknown) => ({ error: error instanceof Error ? error.name : 'Unbekannter Fehler' }))
      .then((result) => {
        writeFileSync(join(app.getPath('userData'), 'will-quit.json'), JSON.stringify(result))
        phase = 'done'
        setImmediate(() => app.quit())
      })
  })
}
