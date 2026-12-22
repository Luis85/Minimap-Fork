/**
 * Die Prüfung der Zusatzargumente eines Wegs (cli-aufrufe/08, ADR 0045): kein Zusatz setzt einen festen Wert, auch nicht
 * über einen anderen Namen. Claude-Flags gelten mit ihren Aliasen (`-r` für `--resume`, `--allowed-tools` für
 * `--allowedTools`) und in der Form `--x=wert`; Codex `-c` trifft einen festen Schlüssel auch über eine Tabelle darüber
 * (`model_providers={…}`) oder einen Schlüssel darunter. Einstellbare Geschwister bleiben frei. Mit `--help` ist ein
 * Flag, das die Hilfe nicht nennt, `flag-unknown`.
 */
import { cliCallPath } from './catalog'
import type { CallPath, CliCallReason } from './types'

/**
 * Namen desselben Claude-Flags in `claude --help` (`-p, --print`, `-r, --resume`, `--allowedTools, --allowed-tools`):
 * Ist einer fest, sind es alle.
 */
const CLAUDE_FLAG_ALIASES: readonly (readonly string[])[] = [
  ['-p', '--print'],
  ['-r', '--resume'],
  ['-v', '--version'],
  ['-h', '--help'],
  ['--allowedTools', '--allowed-tools'],
  ['--disallowedTools', '--disallowed-tools']
]

const aliasesOf = (path: CallPath, name: string): readonly string[] =>
  (path.provider === 'claude' && CLAUDE_FLAG_ALIASES.find((group) => group.includes(name))) || [name]

/** Flags, die der Nutzer nicht setzen darf: Protokoll und Werte je Aufruf, unter jedem ihrer Namen. */
function lockedFlags(path: CallPath): Set<string> {
  const fixed = path.entries.filter((entry) => entry.kind === 'flag' && entry.role !== 'policy')
  const names = fixed.flatMap((entry) => [entry.name, ...(entry.help ? [entry.help] : [])])
  return new Set(names.flatMap((name) => aliasesOf(path, name)))
}

/** Codex-Schlüssel, die der Nutzer nicht mit `-c` überschreiben darf: Protokoll und Werte je Aufruf. */
function lockedConfig(path: CallPath): string[] {
  return path.entries.filter((entry) => entry.kind === 'config' && entry.role !== 'policy').map((e) => e.name)
}

/** Ein Schlüssel ohne Anführungszeichen und Leerzeichen (`a."b"` ist `a.b`). */
const normalKey = (key: string) => key.replace(/["'\s]/g, '')

/** Der Schlüssel hinter `-c schlüssel=wert`, `-cschlüssel=wert` oder `--config=schlüssel=wert`; sonst `undefined`. */
function configKey(arg: string, previous: string | undefined): string | undefined {
  const pair = previous === '-c' || previous === '--config' ? arg : /^(?:--config=|-c(?!-))(.+)$/s.exec(arg)?.[1]
  return pair === undefined ? undefined : normalKey(pair.split('=', 1)[0]!)
}

/** Gleich, eine Tabelle darüber oder ein Schlüssel darunter. */
const touches = (key: string, locked: string) =>
  key === locked || locked.startsWith(key + '.') || key.startsWith(locked + '.')

interface ExtraRules {
  locked: Set<string>
  config: readonly string[]
  known: Set<string> | undefined
}

/** Ein kurzes Flag mit angehängtem Wert (`-rabc`) unter dem Namen des kurzen Flags. */
const shortName = (arg: string) => (/^-[A-Za-z]./.test(arg) ? arg.slice(0, 2) : undefined)

/** Der Grund gegen ein Zusatzargument; `previous` ist das Argument davor (für `-c schlüssel=wert`). */
function extraProblem(arg: string, previous: string | undefined, rules: ExtraRules): CliCallReason | undefined {
  if (!arg || arg.includes('\0')) return 'value-invalid'
  const key = configKey(arg, previous)
  if (key !== undefined && rules.config.some((locked) => touches(key, locked))) return 'flag-locked'
  return arg.startsWith('-') ? flagProblem(arg, rules) : undefined
}

/** Der Grund gegen ein Flag: fest unter seinem Namen oder als kurzes Flag mit Wert, sonst unbekannt in `--help`. */
function flagProblem(arg: string, rules: ExtraRules): CliCallReason | undefined {
  const name = arg.split('=', 1)[0]!
  const short = shortName(arg)
  if (rules.locked.has(name) || (short !== undefined && rules.locked.has(short))) return 'flag-locked'
  return rules.known && !rules.known.has(name) ? 'flag-unknown' : undefined
}

const rulesOf = (path: CallPath, known?: Set<string>): ExtraRules => ({
  locked: lockedFlags(path),
  config: lockedConfig(path),
  known
})

/** Der erste Grund gegen die Zusatzargumente beim Start; mit `help` auch `flag-unknown`. */
export function extraArgsProblem(
  path: CallPath,
  extra: readonly string[],
  help: string | undefined
): CliCallReason | undefined {
  const known = help === undefined ? undefined : new Set(help.match(/--?[A-Za-z][A-Za-z0-9-]*/g))
  const rules = rulesOf(path, known)
  for (const [index, arg] of extra.entries()) {
    const problem = extraProblem(arg, extra[index - 1], rules)
    if (problem) return problem
  }
  return undefined
}

/**
 * Der Grund gegen jedes Zusatzargument eines Wegs beim Speichern und Lesen (ohne `--help`: `flag-unknown` gibt es
 * erst beim Start); `undefined` an der Stelle eines gültigen.
 */
export function extraProblems(pathId: string, extra: readonly string[]): (CliCallReason | undefined)[] {
  const path = cliCallPath(pathId)
  if (!path) return extra.map(() => 'path-unsupported')
  const rules = rulesOf(path)
  return extra.map((arg, index) => extraProblem(arg, extra[index - 1], rules))
}
