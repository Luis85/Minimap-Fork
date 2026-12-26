/**
 * Eingriffe in ein Skript, das eine Akte schreibt: Ein Vorspann für `node --import` hängt sich an die Dateizugriffe des
 * Prozesses und hält ihn an einer bestimmten Stelle an, ändert dort die Akte wie ein fremdes Programm, lässt einen
 * Zugriff scheitern oder beendet den Prozess. Das Skript selbst kennt keinen Schalter dafür.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const RECORD_SCRIPT = join(process.cwd(), '.claude/skills/claim-pr/pr-record.mjs')

export interface Intervention {
  /**
   * `read`: nach dem ersten Lesen der Akte. `write`: vor dem ersten Schreiben im Ordner der Akten, Sperren ausgenommen.
   * `rename`: vor dem Umbenennen Nummer `nth` (ab 1). `cut`: Das erste Schreiben bricht nach der Hälfte ab.
   * `claim`: Keine Sperre lässt sich anlegen, sie scheitert mit `code`.
   */
  at: 'read' | 'write' | 'rename' | 'cut' | 'claim'
  nth?: number
  /** Anhalten, bis die Datei `<hold>.weiter` da ist; davor entsteht `<hold>.da`. */
  hold?: string
  /** Diese Dateien schreiben (Text) oder löschen (`null`). */
  files?: Record<string, string | null>
  /** Der Zugriff scheitert mit diesem Code, `times` mal (Vorgabe: immer). */
  code?: string
  times?: number
  kill?: boolean
}

const source = (plan: Intervention) => `
import fs from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
const plan = ${JSON.stringify(plan)}
const { readFileSync, writeFileSync, renameSync, rmSync, existsSync } = fs
const mine = (path) => /[\\\\/]pull-requests[\\\\/][^\\\\/]*$/.test(String(path))
let seen = 0
let failed = 0
function act() {
  if (plan.hold) {
    writeFileSync(plan.hold + '.da', '')
    while (!existsSync(plan.hold + '.weiter')) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5)
  }
  for (const [file, text] of Object.entries(plan.files ?? {}))
    text === null ? rmSync(file) : writeFileSync(file, text)
  if (plan.kill) process.kill(process.pid, 'SIGKILL')
}
const broken = (code) => Object.assign(new Error(code + ': nachgestellt'), { code })
fs.readFileSync = (path, ...rest) => {
  const read = readFileSync(path, ...rest)
  if (plan.at === 'read' && mine(path) && String(path).endsWith('.md') && !seen++) act()
  return read
}
fs.writeFileSync = (path, data, ...rest) => {
  if (plan.at === 'claim' && String(path).includes('.sperre-')) throw broken(plan.code)
  if (mine(path) && !String(path).includes('.sperre-') && !seen && ['write', 'cut'].includes(plan.at)) {
    seen++
    if (plan.at === 'cut') {
      writeFileSync(path, String(data).slice(0, 20), ...rest)
      act()
      throw broken('ENOSPC')
    }
    act()
  }
  return writeFileSync(path, data, ...rest)
}
fs.renameSync = (from, to) => {
  if (plan.at === 'rename' && mine(to) && ++seen >= (plan.nth ?? 1)) {
    if (seen === (plan.nth ?? 1)) act()
    if (plan.code && failed++ < (plan.times ?? Infinity)) throw broken(plan.code)
  }
  return renameSync(from, to)
}
syncBuiltinESMExports()
`

export interface Ran {
  status: number | null
  signal: string | null
  stdout: string
  stderr: string
}

/** Startet ein Skript, auf Wunsch mit einem Eingriff. */
export function start(
  script: string,
  args: readonly string[],
  { input = '', plan, cwd, env }: { input?: unknown; plan?: Intervention; cwd?: string; env?: NodeJS.ProcessEnv } = {}
): { ran: Promise<Ran>; exited: () => boolean } {
  const preload = plan ? ['--import', `data:text/javascript,${encodeURIComponent(source(plan))}`] : []
  const child = spawn(process.execPath, [...preload, script, ...args], { cwd, env: { ...process.env, ...env } })
  let [stdout, stderr] = ['', '']
  child.stdout.on('data', (part) => (stdout += String(part)))
  child.stderr.on('data', (part) => (stderr += String(part)))
  child.stdin.on('error', () => undefined)
  child.stdin.end(typeof input === 'string' ? input : JSON.stringify(input))
  let exited = false
  const ran = new Promise<Ran>((done, fail) => {
    child.on('error', fail)
    child.on('close', (status, signal) => {
      exited = true
      done({ status, signal, stdout, stderr })
    })
  })
  return { ran, exited: () => exited }
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))

/**
 * Lässt `first` bis nach dem Lesen der Akte laufen, startet dann `second` und lässt `first` erst weiter, wenn `second`
 * fertig ist oder an einer Sperre wartet. So haben ohne Sperre beide denselben Stand gelesen.
 */
export async function together(
  hold: string,
  first: (plan: Intervention) => ReturnType<typeof start>,
  second: () => ReturnType<typeof start>
): Promise<[Ran, Ran]> {
  const one = first({ at: 'read', hold })
  while (!existsSync(`${hold}.da`) && !one.exited()) await pause(5)
  const other = second()
  for (let left = 600; left > 0 && !other.exited(); left -= 20) await pause(20)
  writeFileSync(`${hold}.weiter`, '')
  return Promise.all([one.ran, other.ran])
}

/** Ein leeres Projekt unter `dir` mit dem Ordner der Akten; `files` legt sie an. */
export function recordFolder(dir: string, files: Record<string, string> = {}): string {
  const folder = join(dir, '.minimap', 'pull-requests')
  mkdirSync(folder, { recursive: true })
  for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text)
  return folder
}

/** Jede Datei im Ordner mit ihrem Inhalt, auch versteckte. */
export const contents = (folder: string): Record<string, string> =>
  Object.fromEntries(
    readdirSync(folder)
      .sort()
      .map((name) => [name, readFileSync(join(folder, name), 'utf8')])
  )
