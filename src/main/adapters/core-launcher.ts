/**
 * Adapter „Start des Kerns“ (agenten-zugriff/32): findet das Programm der App neben der CLI, die mit ihr ausgeliefert
 * wird, und startet es mit `serve` über Pipes.
 *
 * Die CLI liegt im Paket unter `bin/` in den Ressourcen (`electron-builder.yml`), das Programm der App von dort aus:
 * - **Windows:** `resources\bin\minimap.exe` → `Minimap.exe`
 * - **macOS:** `Minimap.app/Contents/Resources/bin/minimap` → `Minimap.app/Contents/MacOS/Minimap`
 * - **Linux:** `resources/bin/minimap` → `minimap` (entpackter Ordner; aus einem AppImage heraus ungeprüft)
 */
import { spawn } from 'node:child_process'
import { realpath, stat } from 'node:fs/promises'
import { posix, win32 } from 'node:path'
import { createInterface } from 'node:readline'
import { AGENT_DOOR_VARIABLE } from '../../shared/agent-api/server-identity'
import { AGENT_TOKEN_VARIABLE, CLIENT_TOKEN_VARIABLE } from '../../shared/agent-api/caller-tokens'
import type { CoreEnd, CoreLauncher, CoreProcess } from '../ports/core-launcher'
import type { PlatformId } from '../ports/host-platform'

/** So startet die App: ihr Programm und, was vor `serve` steht (beim Entwickeln der Einstieg). */
interface AppProgram {
  file: string
  args?: readonly string[]
  /** Was ganz am Ende steht, etwa der Ordner eines eigenen Profils: `serve` muss das erste Argument bleiben. */
  last?: readonly string[]
}

type Environment = Readonly<Record<string, string | undefined>>

interface CoreLauncherOptions {
  system: PlatformId
  env: Environment
  /** Wo das Programm der App liegt; `undefined`, wenn es fehlt. */
  program: () => Promise<AppProgram | undefined>
}

/** Der Ort des Programms der App zu dem der CLI, je System. */
export function appProgramPath(cli: string, system: PlatformId): string {
  if (system === 'win32') return win32.join(win32.dirname(cli), '..', '..', 'Minimap.exe')
  const up = posix.join(posix.dirname(cli), '..', '..')
  return system === 'darwin' ? posix.join(up, 'MacOS', 'Minimap') : posix.join(up, 'minimap')
}

/** Das Programm der App neben der CLI `cli`; ein Verweis im `PATH` zählt nach seinem Ziel. */
export async function appProgramBeside(cli: string, system: PlatformId): Promise<AppProgram | undefined> {
  try {
    const file = appProgramPath(await realpath(cli), system)
    return (await stat(file)).isFile() ? { file } : undefined
  } catch {
    return undefined
  }
}

/**
 * Was der Kern nicht erbt: `ELECTRON_RUN_AS_NODE` (setzen manche Terminals; damit startete kein Electron), dazu Tür und
 * Tokens der CLI. Sie gehören dem Aufrufer; geerbt bekäme sie jeder Agent, den der Kern startet.
 */
const NOT_INHERITED = ['ELECTRON_RUN_AS_NODE', AGENT_DOOR_VARIABLE, AGENT_TOKEN_VARIABLE, CLIENT_TOKEN_VARIABLE]

export const coreEnvironment = (env: Environment): Record<string, string | undefined> =>
  Object.fromEntries(Object.entries(env).filter(([name]) => !NOT_INHERITED.includes(name.toUpperCase())))

/** Ohne Anzeige startet Electron unter Linux nur mit diesem Schalter; mit Anzeige kann der Kern später Fenster öffnen. */
export const displaySwitches = (system: PlatformId, env: Environment): string[] =>
  system === 'linux' && !env['DISPLAY'] && !env['WAYLAND_DISPLAY'] ? ['--ozone-platform=headless'] : []

/** So viel vom Ende seiner Ausgabe auf stderr nennt die CLI, wenn der Kern nicht startet. */
const ERRORS_KEPT = 4_000
/** So lange liest die CLI unter Windows nach dem Ende des Kerns noch, was in den Pipes steht. */
const READ_AFTER_EXIT_MS = 500

function start(
  { file, args = [], last = [] }: AppProgram,
  { system, env }: CoreLauncherOptions,
  onLine: (line: string) => void,
  more: readonly string[]
) {
  // Abgelöst auf jedem System: Der Kern überlebt die CLI, solange noch etwas läuft (E263), und Strg+C geht nur an sie.
  // Unter Unix ist er dafür in einer eigenen Session. Unter Windows steckte er sonst im Job-Objekt von libuv, das mit
  // der CLI alles darin beendet (`KILL_ON_JOB_CLOSE`, deps/uv/src/win/process.c). Die Pipes bleiben ihm auch dort, und
  // ein Konsolenfenster gibt es nicht: `Minimap.exe` ist kein Konsolenprogramm, und abgelöst startet es ohne Konsole.
  // Darum auch kein `windowsHide`: Es verbärge nur das erste Fenster, das der Kern später öffnet (`SW_HIDE`).
  const child = spawn(file, [...args, 'serve', ...more, ...displaySwitches(system, env), ...last], {
    env: coreEnvironment(env),
    stdio: ['pipe', 'pipe', 'pipe'],
    detached: true
  })
  let errors = ''
  child.stderr.setEncoding('utf8').on('data', (chunk: string) => void (errors = (errors + chunk).slice(-ERRORS_KEPT)))
  createInterface({ input: child.stdout }).on('line', onLine)
  // Der Kern kann enden, während eine Zeile unterwegs ist.
  child.stdin.on('error', () => {})
  // Unter Windows erbt jedes Programm, das der Kern startet, seine Enden der Pipes. Überlebt eines den Kern, etwa der
  // Hintergrunddienst von Claude Code, bliebe `close` aus und der Befehl hinge, bis auch dieses endet.
  if (system === 'win32')
    child.once('exit', () =>
      setTimeout(() => {
        child.stdout.destroy()
        child.stderr.destroy()
      }, READ_AFTER_EXIT_MS)
    )
  const ended = new Promise<CoreEnd>((resolve) => {
    // Kein Start: Dann kommt kein `close`.
    child.once('error', (error) => resolve({ code: null, errors: error.message }))
    child.once('close', (code) => resolve({ code, errors }))
  })
  return {
    send: (line) => void child.stdin.write(`${line}\n`),
    kill: () => void child.kill('SIGKILL'),
    ended
  } satisfies CoreProcess
}

/** Ein Kern, der nicht startete: Er ist schon zu Ende, und seine Ausgabe nennt den Fehler. */
const neverStarted = (errors: string): CoreProcess => ({
  send() {},
  kill() {},
  ended: Promise.resolve({ code: null, errors })
})

export function coreLauncher(options: CoreLauncherOptions): CoreLauncher {
  return {
    async launch(onLine, more = []) {
      const program = await options.program()
      if (!program) return { reason: 'app-not-found' }
      try {
        return start(program, options, onLine, more)
      } catch (error) {
        // Manche Fehler wirft `spawn` sofort, statt `error` zu melden, etwa ETXTBSY während eines Updates.
        return neverStarted(error instanceof Error ? error.message : String(error))
      }
    }
  }
}
