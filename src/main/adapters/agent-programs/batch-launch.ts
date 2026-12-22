/**
 * Wie ein Programm von Codex oder Antigravity startet (cli-aufrufe/07, Q30): direkt, oder unter Windows eine
 * Batch-Datei (`agy.cmd`, `.bat`) über die Shell des Systems wie die Vorbereitung (`setup-shell.ts`:
 * `cmd.exe /d /s /c "…"`). Node startet eine Batch-Datei ohne Shell nicht (`EINVAL`).
 *
 * `cmd.exe` liest die Zeile zweimal: beim Start und noch einmal in der Batch-Datei, wenn `%*` die Argumente
 * einsetzt. Darum steht jedes Argument in Anführungszeichen (`\` und `"` wie für Programme unter Windows) und jedes
 * Zeichen, das `cmd.exe` auswertet, samt den Anführungszeichen, zweimal mit `^` geschützt; so kommt `&`, `|`, `%`
 * oder `"` in einem Prompt als Text an. Einen Zeilenumbruch oder ein Nullzeichen kann `cmd.exe` nicht weitergeben:
 * Solche Argumente starten nichts.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import type { PlatformId } from '../../ports/host-platform'

export interface ProgramLaunch {
  file: string
  args: string[]
  /** Unter Windows: die Zeile für `cmd.exe` geht unverändert weiter. */
  windowsVerbatimArguments: boolean
  /** Startet über `cmd.exe`: Beenden muss den Baum treffen, nicht nur die Shell. */
  viaShell: boolean
}

/** Was `cmd.exe` auswertet, auch innerhalb der Zeile einer Batch-Datei. */
const META = /([()\][%!^"`<>&|;, *?])/g
const UNCARRIABLE = /[\0\r\n]/

const isBatch = (file: string) => /\.(?:cmd|bat)$/i.test(file)
/** Mit Laufwerk oder UNC-Präfix: eine solche Datei gibt es nur unter Windows. */
const isWindowsPath = (file: string) => /^(?:[A-Za-z]:[\\/]|\\\\)/.test(file)

/** Ein Argument, wie ein Programm unter Windows es aus der Zeile liest, und zweimal für `cmd.exe` geschützt. */
export function batchArgument(arg: string): string {
  const quoted = `"${arg.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\*)$/, '$1$1')}"`
  return quoted.replace(META, '^$1').replace(META, '^$1')
}

/**
 * Der Start von `file` mit `args`; `undefined`, wenn eine Batch-Datei ein Argument nicht weitergeben kann.
 * `id`: das System; ohne Angabe zeigt der Pfad, ob es Windows ist (die Adapter der Starts kennen die Plattform nicht,
 * ihr Programm kommt aus der Programmsuche). `comSpec`: die Shell des Systems (`%ComSpec%`), sonst `cmd.exe`.
 */
export function programLaunch(
  file: string,
  args: readonly string[],
  id: PlatformId | undefined = undefined,
  comSpec: string | undefined = process.env['ComSpec']
): ProgramLaunch | undefined {
  const windows = id === undefined ? isWindowsPath(file) : id === 'win32'
  if (!windows || !isBatch(file)) return { file, args: [...args], windowsVerbatimArguments: false, viaShell: false }
  if (args.some((arg) => UNCARRIABLE.test(arg))) return undefined
  const line = [file.replace(META, '^$1'), ...args.map(batchArgument)].join(' ')
  return {
    file: comSpec ?? 'cmd.exe',
    args: ['/d', '/s', '/c', `"${line}"`],
    windowsVerbatimArguments: true,
    viaShell: true
  }
}

/** Beendet das Programm; über die Shell gestartet samt allem darunter (`taskkill /T`), sonst liefe `agy` weiter. */
export function stopProgram(
  child: ChildProcess,
  launch: Pick<ProgramLaunch, 'viaShell'>,
  signal: NodeJS.Signals
): void {
  try {
    if (launch.viaShell && child.pid !== undefined)
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' }).on(
        'error',
        () => child.kill(signal)
      )
    else child.kill(signal)
  } catch {
    // Schon beendet.
  }
}
