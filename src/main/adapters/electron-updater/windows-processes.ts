/** NSIS beendet auch die laufenden Helfer anderer Programme im Installationsordner (updates/03). */
import { execFile } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { win32 } from 'node:path'
import { promisify } from 'node:util'
import * as v from 'valibot'
import { containsPath } from '../../../shared/path-containment'

// Geschützte Systemprozesse geben ihren Pfad nicht preis. Ein fehlender Pfad ist nur
// dann entscheidend, wenn ein Programm dieses Namens zum Paket gehören könnte.
const inventory = `
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$files = @(Get-ChildItem -LiteralPath $env:UPDATE_INSTALL_FOLDER -Recurse -Force -File -Filter '*.exe' | Select-Object -ExpandProperty Name)
# Nur für direkte Kinder mit möglichem Crashpad-Schalter die Befehlszeile ausgeben.
$command = @{ Name = 'CommandLine'; Expression = {
  if ($_.ParentProcessId -eq [uint32]$env:UPDATE_PARENT_PID -and $_.CommandLine -like '*--type=crashpad-handler*') { $_.CommandLine } else { $null }
} }
$started = @{ Name = 'Started'; Expression = {
  if ($null -ne $_.CreationDate) { ([DateTimeOffset]$_.CreationDate).ToUnixTimeMilliseconds() } else { $null }
} }
$processes = @(Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, Name, ExecutablePath, CommandLine, CreationDate |
  Select-Object ProcessId, ParentProcessId, Name, ExecutablePath, $command, $started)
ConvertTo-Json -Compress -Depth 3 -InputObject @{ files = $files; processes = $processes }
`
const snapshot = v.object({
  files: v.array(v.string()),
  processes: v.array(
    v.object({
      ProcessId: v.number(),
      ParentProcessId: v.optional(v.number()),
      Started: v.nullish(v.number()),
      CommandLine: v.nullish(v.string()),
      Name: v.string(),
      ExecutablePath: v.nullable(v.string())
    })
  )
})

type ResolvePath = (path: string) => string | undefined

/** CIM und der Aufruf der App können dieselbe Datei über Kurznamen oder Junctions erreichen. */
function canonicalPath(path: string): string | undefined {
  try {
    return realpathSync.native(path)
  } catch {
    return undefined
  }
}

/** Crashpad fehlt in getAppMetrics. Der Schalter muss ein eigenes Argument vor dem Ende der Optionen sein. */
function crashpadHandler(command: string | null | undefined): boolean {
  if (!command) return false
  const args = command.match(/(?:[^\s"]|"(?:[^"\\]|\\.)*")+/g) ?? []
  for (const arg of args.slice(1)) {
    const option = arg.replace(/^"(.*)"$/, '$1')
    if (option === '--') return false
    if (option.startsWith('--type=')) return option === '--type=crashpad-handler'
  }
  return false
}

type Entry = v.InferOutput<typeof snapshot>['processes'][number]

/** null schließt ein fremdes Programm aus, undefined lässt die Prüfung offen. */
function candidate(item: Entry, root: string, possible: (name: string) => boolean, resolve: ResolvePath) {
  const path = item.ExecutablePath
  if (!path || !win32.isAbsolute(path)) return possible(item.Name) ? undefined : null
  if (!possible(item.Name) && !possible(win32.basename(path)) && !containsPath(root, path, 'win32')) return null
  return resolve(path)
}

function ownChild(item: Entry, pid: number, own: readonly number[], previous: readonly number[]) {
  if (own.includes(item.ProcessId)) return true
  // Bei inzwischen beendeten Kindern keine fremde Instanz mit neu vergebener PID ausnehmen.
  return item.ParentProcessId === pid && (previous.includes(item.ProcessId) || crashpadHandler(item.CommandLine))
}

export function programsInPackage(
  raw: unknown,
  executable: string,
  pid: number,
  own: readonly number[] = [],
  resolve: ResolvePath = (path) => path,
  previous: readonly number[] = [],
  onNull?: () => void,
  closing = false
): readonly string[] | undefined {
  const result = v.safeParse(snapshot, raw)
  if (!result.success) return undefined
  const app = resolve(executable)
  if (!app) return undefined
  const root = win32.dirname(app)
  const { files, processes } = result.output
  // Die Windows-Probe meldet nur, ob PowerShell ein echtes null ausgegeben hat.
  if (onNull && processes.some((item) => item.CommandLine === null)) onNull()
  const packaged = new Set(files.map((file) => file.toLowerCase()))
  if (!packaged.has(win32.basename(app).toLowerCase())) return undefined
  const owner = processes.find((item) => item.ProcessId === pid)
  if (!owner?.ExecutablePath || !win32.isAbsolute(owner.ExecutablePath)) return undefined
  if (resolve(owner.ExecutablePath)?.toLowerCase() !== app.toLowerCase()) return undefined
  return runningPrograms(processes, owner, { root, app, packaged, resolve, own, previous, closing })
}

interface Inventory {
  root: string
  app: string
  packaged: Set<string>
  resolve: ResolvePath
  own: readonly number[]
  previous: readonly number[]
  closing: boolean
}

// OpenConsole wird von ConPTY gestartet und fehlt in getAppMetrics. Nur die mitgelieferte
// Datei darf der App gehören. Eine PID ohne zeitlich passende Elternkette genügt nicht.
function ownConsole(item: Entry, processes: Entry[], owner: Entry, own: readonly number[]) {
  const seen = new Set<number>()
  let child = item
  while (child.ParentProcessId && !seen.has(child.ProcessId)) {
    seen.add(child.ProcessId)
    const parent = processes.find((entry) => entry.ProcessId === child.ParentProcessId)
    if (!parent || parent.Started == null || child.Started == null || parent.Started > child.Started) return false
    if (parent === owner || own.includes(parent.ProcessId)) return true
    child = parent
  }
  return false
}

function consolePath(root: string) {
  return win32
    .join(
      root,
      'resources',
      'app.asar.unpacked',
      'node_modules',
      'node-pty',
      'prebuilds',
      'win32-x64',
      'conpty',
      'OpenConsole.exe'
    )
    .toLowerCase()
}

function runningPrograms(
  processes: Entry[],
  owner: Entry,
  { root, app, packaged, resolve, own, previous, closing }: Inventory
) {
  const running = new Set<string>()
  // Auch eine gekürzte Datei wie MINIMA~1.EXE könnte ein Helfer sein.
  const possible = (name: string) => packaged.has(name.toLowerCase()) || /~\d+\.exe$/i.test(name)
  for (const item of processes) {
    if (item === owner) continue
    const real = candidate(item, root, possible, resolve)
    if (real === null) continue
    if (!real) return undefined
    // Ein Agentenserver unter resources/bin heißt ebenfalls minimap.exe. Die PID allein genügt nicht.
    if (real.toLowerCase() === app.toLowerCase() && ownChild(item, owner.ProcessId, own, previous)) continue
    if (!closing && real.toLowerCase() === consolePath(root) && ownConsole(item, processes, owner, own)) continue
    if (containsPath(root, real, 'win32')) running.add(win32.basename(real))
  }
  return [...running].sort()
}

function parseAnswer(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** Pro Entscheidung eine neue Momentaufnahme. Bei fehlenden Rechten oder Zeitüberschreitung bleibt das Update liegen. */
export async function windowsProcesses(
  own: () => readonly number[],
  report?: (reason: 'timeout' | 'unreadable' | 'failed') => void,
  onNull?: () => void,
  closingTimeout?: number
): Promise<readonly string[] | undefined> {
  try {
    const shell = win32.join(
      process.env['SystemRoot'] || 'C:\\Windows',
      'System32',
      'WindowsPowerShell',
      'v1.0',
      'powershell.exe'
    )
    const before = own()
    const { stdout } = await promisify(execFile)(shell, ['-NoProfile', '-NonInteractive', '-Command', inventory], {
      env: {
        ...process.env,
        UPDATE_INSTALL_FOLDER: win32.dirname(process.execPath),
        UPDATE_PARENT_PID: String(process.pid)
      },
      windowsHide: true,
      encoding: 'utf8',
      // Schon der erste CIM-Aufruf in der Windows-Probe brauchte fast fünf Sekunden.
      timeout: closingTimeout ?? 15_000
    })
    const after = own()
    const programs = programsInPackage(
      parseAnswer(stdout),
      process.execPath,
      process.pid,
      after,
      canonicalPath,
      before,
      onNull,
      closingTimeout !== undefined
    )
    if (!programs) report?.('unreadable')
    return programs
  } catch (error) {
    // execFile beendet den Prozess beim Fristablauf. Die Ausnahme kann den vollständigen Aufruf enthalten.
    const timeout = typeof error === 'object' && error !== null && 'killed' in error && error.killed === true
    report?.(timeout ? 'timeout' : 'failed')
    return undefined
  }
}
