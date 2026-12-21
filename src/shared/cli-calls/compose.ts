/**
 * Die Zusammensetzung eines Aufrufs (cli-aufrufe/02, ADR 0045): rein, für Start und Vorschau dieselbe. Folge:
 * Protokolleinträge und Richtlinieneinträge (Vorgabe oder Abweichung) mit den Werten je Aufruf in der Folge des
 * Katalogs, dann Zusatzargumente; Umgebung aus Zusatzvariablen und zuletzt Protokollvariablen, damit keine
 * Zusatzvariable sie verdeckt. Ergebnis `CallPlan` oder ein Grund, nie eine Ausnahme.
 */
import type { Refused } from '../file-problem'
import { cliCallPath } from './catalog'
import type { CallEntry, CallPath, CallPlan, CallValue, CliCallReason, PathOverrides, PerCall } from './types'

type Composed<T> = T | Refused<CliCallReason>
const refuse = (reason: CliCallReason): Refused<CliCallReason> => ({ reason })

/** Ein Variablenname, wie ihn jede Plattform nimmt. */
const VARIABLE_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/
/** Minimaps eigene Variablen (`shared/env-catalog.ts`) setzt nur Minimap. */
const OWN_VARIABLE = /^MINIMAP_/i

const hasNul = (value: CallValue): boolean =>
  typeof value === 'object' && [value.value].flat().some((part) => part.includes('\0'))

/** Wer einen Eintrag setzen darf: Abweichungen nur `policy`, Werte je Aufruf nur `call`. */
function checkSetter(entry: CallEntry | undefined, role: 'policy' | 'call'): CliCallReason | 'unknown' | undefined {
  if (!entry) return 'unknown'
  return entry.role === role ? undefined : 'flag-locked'
}

/** Der wirksame Wert je Eintrag: Vorgabe, Abweichung (nur `policy`) oder Wert je Aufruf (nur `call`). */
function effectiveValues(
  path: CallPath,
  overrides: PathOverrides,
  values: PerCall['values']
): Composed<Map<string, CallValue>> {
  const byId = new Map(path.entries.map((entry) => [entry.id, entry]))
  const effective = new Map(path.entries.map((entry) => [entry.id, entry.default]))
  for (const [id, value] of Object.entries(overrides.entries ?? {})) {
    const problem = checkSetter(byId.get(id), 'policy')
    if (problem === 'flag-locked') return refuse(problem)
    // Eine Abweichung für einen Eintrag, den der Katalog nicht mehr kennt, wirkt nicht.
    if (!problem) effective.set(id, value)
  }
  for (const [id, value] of Object.entries(values)) {
    const problem = checkSetter(byId.get(id), 'call')
    if (problem) return refuse(problem === 'unknown' ? 'value-invalid' : problem)
    effective.set(id, value)
  }
  return [...effective.values()].some(hasNul) ? refuse('value-invalid') : effective
}

const text = (value: CallValue | undefined): string | undefined =>
  typeof value === 'object' && typeof value.value === 'string' ? value.value : undefined

/** Das JSON von `--settings` aus den Einträgen `settings-key`; ein Wert, der kein JSON ist, ist ungültig. */
function settingsJson(path: CallPath, effective: Map<string, CallValue>): Composed<string> {
  const settings: Record<string, unknown> = {}
  for (const entry of path.entries) {
    if (entry.kind !== 'settings-key') continue
    const value = text(effective.get(entry.id))
    if (value === undefined) continue
    try {
      settings[entry.name] = JSON.parse(value)
    } catch {
      return refuse('value-invalid')
    }
  }
  return JSON.stringify(settings)
}

function flagArgs(entry: CallEntry, value: CallValue | undefined, settings: string): string[] {
  if (entry.gathers) return [entry.name, settings]
  if (value === undefined || value === 'absent') return []
  if (value === 'present') return [entry.name]
  if (entry.joined && typeof value.value === 'string') return [`${entry.name}=${value.value}`]
  return [entry.name, ...[value.value].flat()]
}

function entryArgs(path: CallPath, effective: Map<string, CallValue>): Composed<string[]> {
  const settings = settingsJson(path, effective)
  if (typeof settings !== 'string') return settings
  return path.entries.flatMap((entry) => {
    if (entry.kind !== 'flag') return []
    const drop = entry.dropWith
    if (drop && text(effective.get(drop.entry)) === drop.value) return []
    return flagArgs(entry, effective.get(entry.id), settings)
  })
}

/** Flags, die der Nutzer nicht setzen darf: Protokoll und Werte je Aufruf, auch unter dem Namen in `--help`. */
function lockedFlags(path: CallPath): Set<string> {
  const fixed = path.entries.filter((entry) => entry.kind === 'flag' && entry.role !== 'policy')
  return new Set(fixed.flatMap((entry) => [entry.name, ...(entry.help ? [entry.help] : [])]))
}

function extraArgs(path: CallPath, extra: readonly string[], help: string | undefined): Composed<readonly string[]> {
  const locked = lockedFlags(path)
  const known = help === undefined ? undefined : new Set(help.match(/--?[A-Za-z][A-Za-z-]*/g))
  for (const arg of extra) {
    if (!arg || arg.includes('\0')) return refuse('value-invalid')
    if (!arg.startsWith('-')) continue
    const name = arg.split('=', 1)[0]!
    if (locked.has(name)) return refuse('flag-locked')
    if (known && !known.has(name)) return refuse('flag-unknown')
  }
  return extra
}

/** Zusatzvariablen: gültiger Name ohne NUL im Wert, nie eine Variable, die Minimap selbst setzt. */
function extraVariable(
  { name, value }: { name: string; value: string },
  fixed: Set<string>
): CliCallReason | undefined {
  if (!VARIABLE_NAME.test(name) || value.includes('\0')) return 'value-invalid'
  if (fixed.has(name.toUpperCase()) || OWN_VARIABLE.test(name)) return 'flag-locked'
  return undefined
}

function environment(
  path: CallPath,
  overrides: PathOverrides,
  own: PerCall['env']
): Composed<{ env: Record<string, string> }> {
  const variables = path.entries.filter((entry) => entry.kind === 'env' && entry.name !== '*')
  const fixed = new Set(variables.map((entry) => entry.name.toUpperCase()))
  const env: Record<string, string> = {}
  for (const variable of overrides.env ?? []) {
    const problem = extraVariable(variable, fixed)
    if (problem) return refuse(problem)
    env[variable.name] = variable.value
  }
  // Protokollvariablen zuletzt: nur die, die der Weg nennt.
  const protocol = Object.entries(own ?? {})
  if (protocol.some(([name, value]) => !fixed.has(name.toUpperCase()) || value.includes('\0')))
    return refuse('value-invalid')
  return { env: { ...env, ...Object.fromEntries(protocol) } }
}

/** Die Umgebung, die der Prozess erbt: die Allowlist, wenn der Weg eine nennt, sonst die der Plattform. */
function inherited(path: CallPath): CallPlan['environment'] {
  const all = path.entries.find((entry) => entry.kind === 'env' && entry.name === '*')
  return all && typeof all.default === 'object' ? 'allowlist' : 'platform'
}

/** Eine Eingabe als Argument steht nach den Zusatzargumenten hinter `--`; eine leere entfällt (cli-aufrufe/03). */
function inputArgs(path: CallPath, input: PerCall['input']): string[] {
  return path.input === 'argument' && input?.value ? ['--', input.value] : []
}

export function composeCall(pathId: string, overrides: PathOverrides, perCall: PerCall): Composed<CallPlan> {
  const path = cliCallPath(pathId)
  if (!path) return refuse('path-unsupported')
  const { input } = perCall
  if ((input?.kind ?? 'none') !== path.input) return refuse('value-invalid')
  if (path.input === 'argument' && input?.value.includes('\0')) return refuse('value-invalid')
  const effective = effectiveValues(path, overrides, perCall.values)
  if ('reason' in effective) return effective
  const args = entryArgs(path, effective)
  if ('reason' in args) return args
  const extra = extraArgs(path, overrides.extra ?? [], perCall.help)
  if ('reason' in extra) return extra
  const variables = environment(path, overrides, perCall.env)
  if ('reason' in variables) return variables
  const { id, provider, mode } = path
  return {
    path: id,
    provider,
    mode,
    args: [...args, ...extra, ...inputArgs(path, input)],
    env: variables.env,
    environment: inherited(path),
    stdin: path.input === 'argument' ? '' : (input?.value ?? '')
  }
}

/**
 * Die Pflichtliste für `--help` aus der wirksamen Zusammensetzung: alle Flags außer den entfernten Richtlinienwerten.
 * Werte je Aufruf gehören dazu, weil jeder Aufruf sie setzen kann; ein entferntes `--safe-mode` wird nicht verlangt.
 */
export function requiredFlags(pathId: string, overrides: PathOverrides): string[] | undefined {
  const path = cliCallPath(pathId)
  if (!path) return undefined
  const effective = effectiveValues(path, overrides, {})
  if ('reason' in effective) return undefined
  return path.entries.flatMap((entry) => {
    if (entry.kind !== 'flag' || entry.help === false) return []
    if (entry.role !== 'call' && effective.get(entry.id) === 'absent') return []
    return [entry.help ?? entry.name]
  })
}
