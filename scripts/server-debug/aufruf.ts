/** Der Aufruf von `npm run server:debug`. Rein. */
import { homedir } from 'node:os'
import { join } from 'node:path'
import { LIMITS } from './waechter.ts'

export const USAGE = `Aufruf: npm run server:debug -- <befehl> [--profil=<ordner>]
  stand                                  wer läuft, Last, Speicher und das Protokoll seit dem letzten Start
  lauschen [--minuten=<n>] [--einmal] [--ab=<ms>]
                                         je Ereignis eine Zeile; --einmal endet nach dem ersten
  messen [--minuten=<n>] [--vergleich=<datei>]
                                         misst von außen, speichert und vergleicht
  auswerten [--seit=<30m|2h|Zeitpunkt>]  Stillstände, Warnungen, Abbrüche; ohne Angabe seit dem letzten Start`

export interface Call {
  command: 'stand' | 'lauschen' | 'messen' | 'auswerten'
  profile: string
  minutes: number
  once: boolean
  stallMs: number
  compare?: string
  /** Fehlt es, gilt der letzte Start. */
  since?: number
}

/** Je Befehl seine Schalter und die Vorgabe für `--minuten`. */
const COMMANDS: Record<Call['command'], { flags: string[]; minutes: number }> = {
  stand: { flags: [], minutes: 0 },
  lauschen: { flags: ['minuten', 'einmal', 'ab'], minutes: 60 },
  messen: { flags: ['minuten', 'vergleich'], minutes: 5 },
  auswerten: { flags: ['seit'], minutes: 0 }
}
const MOST_MINUTES = 12 * 60
const isCommand = (word: string | undefined): word is Call['command'] =>
  word !== undefined && Object.hasOwn(COMMANDS, word)

/** Wo die App ihr Profil hat; so nennt es Electron. */
export function profileFolder(platform: string, env: Record<string, string | undefined>, home = homedir()): string {
  if (platform === 'darwin') return join(home, 'Library/Application Support/Minimap')
  if (platform === 'win32') return join(env['APPDATA'] ?? join(home, 'AppData/Roaming'), 'Minimap')
  return join(env['XDG_CONFIG_HOME'] || join(home, '.config'), 'Minimap')
}

function momentIn(text: string, now: number): number | undefined {
  const [, amount, unit] = /^(\d+)([mh])$/.exec(text) ?? []
  if (amount) return now - Number(amount) * (unit === 'h' ? 3_600_000 : 60_000)
  const at = Date.parse(text)
  return Number.isNaN(at) ? undefined : at
}

function positive(text: string | undefined, otherwise: number, most: number): number | undefined {
  if (text === undefined) return otherwise
  const value = Number(text)
  return value > 0 && value <= most ? value : undefined
}

/** Die Schalter dieses Befehls; `undefined`, wenn einer nicht dazugehört oder ihm der Wert fehlt. */
function flagsFrom(args: readonly string[], allowed: readonly string[]): Map<string, string> | undefined {
  const given = new Map<string, string>()
  for (const arg of args) {
    const [, name = '', value] = /^--([a-z]+)(?:=(.+))?$/.exec(arg) ?? []
    if (!allowed.includes(name) || (value === undefined) !== (name === 'einmal')) return undefined
    given.set(name, value ?? '')
  }
  return given
}

/** `undefined` bei einem falschen Aufruf. */
export function callFrom(args: readonly string[], profile: string, now: number): Call | undefined {
  const [command, ...rest] = args
  if (!isCommand(command)) return undefined
  const { flags, minutes: usual } = COMMANDS[command]
  const given = flagsFrom(rest, [...flags, 'profil'])
  const minutes = positive(given?.get('minuten'), usual, MOST_MINUTES)
  const stallMs = positive(given?.get('ab'), LIMITS.stallMs, Number.MAX_SAFE_INTEGER)
  if (!given || minutes === undefined || stallMs === undefined) return undefined
  const call: Call = { command, profile: given.get('profil') ?? profile, minutes, once: given.has('einmal'), stallMs }
  const compare = given.get('vergleich')
  if (compare !== undefined) call.compare = compare
  const seit = given.get('seit')
  if (seit === undefined) return call
  const since = momentIn(seit, now)
  return since === undefined ? undefined : { ...call, since }
}
