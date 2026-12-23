/**
 * Die Datei `userData/cli-calls.json` (cli-aufrufe/07, ADR 0045), rein: lesen, je Anbieter einen gewählten Pfad setzen
 * und entfernen, und wann die Version eines gewählten Programms passt.
 *
 * Form: `{ programs: { claude?, codex?, antigravity? }, paths }`, `version` setzt der Port; die Abweichungen je Weg
 * (`paths`, cli-aufrufe/08) liest und schreibt `stored.ts`. Jeder Pfad wird für sich gelesen (Valibot); ein ungültiger fällt weg, der Anbieter
 * sucht dann automatisch, die übrigen wirken. Geschrieben wird nur der eine Schlüssel, der Rest der Datei bleibt.
 */
import * as v from 'valibot'
import { executableFile } from '../provider-settings'
import { stripVTControlCharacters } from '../terminal/vt-control'
import { asObject, isRecord } from '../util/as-object'

/** Die Anbieter mit eigenem Programm; Minimaps eigene Prozesse starten die App selbst. */
const PROGRAM_PROVIDERS = ['claude', 'codex', 'antigravity'] as const
export type ProgramProvider = (typeof PROGRAM_PROVIDERS)[number]
export type ChosenPrograms = Partial<Record<ProgramProvider, string>>
/** Der Weg der Proben je Anbieter, etwa für `--version` der Programmsuche. */
export const PROBE_PATHS: Readonly<Record<ProgramProvider, string>> = {
  claude: 'claude.probe',
  codex: 'codex.probe',
  antigravity: 'antigravity.probe'
}

/** Ein Eintrag, der nicht wirkt; ohne Pfad, das Protokoll nennt nur Anbieter und Grund. */
interface InvalidProgram {
  provider?: ProgramProvider
  reason: 'shape' | 'unknown-program'
}

const isProvider = (key: string): key is ProgramProvider => (PROGRAM_PROVIDERS as readonly string[]).includes(key)

/** Liest den Inhalt der Datei (ohne `version`); `undefined` heißt: keine Datei. */
export function readCliCallFile(value: unknown): { programs: ChosenPrograms; invalid: InvalidProgram[] } {
  const programs: ChosenPrograms = {}
  const invalid: InvalidProgram[] = []
  const stored = asObject(value)['programs']
  if (stored === undefined) return { programs, invalid }
  if (!isRecord(stored)) return { programs, invalid: [{ reason: 'shape' }] }
  for (const [key, file] of Object.entries(stored)) {
    if (!isProvider(key)) invalid.push({ reason: 'unknown-program' })
    else if (v.is(executableFile, file)) programs[key] = file
    else invalid.push({ provider: key, reason: 'shape' })
  }
  return { programs, invalid }
}

/** Der Inhalt mit gewähltem Pfad für `provider`; `undefined` kehrt zur automatischen Suche zurück. */
export function withProgram(
  content: unknown,
  provider: ProgramProvider,
  file: string | undefined
): Record<string, unknown> {
  const { programs, ...rest } = asObject(content)
  const { [provider]: _old, ...others } = asObject(programs)
  const next = file === undefined ? others : { ...others, [provider]: file }
  return Object.keys(next).length ? { ...rest, programs: next } : rest
}

/** Eine Ausgabe ohne Farben und ohne Zwischenstände eines Spinners; ein Zeilenende von Windows ist keiner. */
export const plainOutput = (output: string): string =>
  stripVTControlCharacters(output)
    .split(/\r*\n/)
    .map((line) => line.replace(/\r+$/, ''))
    .map((line) => line.slice(line.lastIndexOf('\r') + 1))
    .join('\n')
    .trim()

const VERSION_OUTPUT: Readonly<Record<ProgramProvider, RegExp>> = {
  claude: /^(\d+\.\d+\.\d+) \(Claude Code\)/,
  codex: /^codex-cli (\d{1,5}\.\d{1,5}\.\d{1,5})$/,
  antigravity: /^(?:agy\s+)?v?(\d+\.\d+(?:\.\d+)?)\b/i
}

/** Die Mindestversion von Codex für jeden Weg: 0.175, die erste mit dem geprüften App Server. */
function codexSupported(version: string): boolean {
  const [major = 0, minor = 0] = version.split('.').map(Number)
  return major > 0 || minor >= 175
}

/**
 * Die Version aus der Ausgabe von `--version` und ob Minimap sie nimmt; `undefined`: nicht das Programm des Anbieters.
 * Claude nennt sich in der Ausgabe, Codex heißt `codex-cli`; `agy` nennt eine Nummer als erstes Wort.
 */
export function programRelease(
  provider: ProgramProvider,
  output: string
): { version: string; supported: boolean } | undefined {
  const version = VERSION_OUTPUT[provider].exec(plainOutput(output))?.[1]
  return version === undefined ? undefined : { version, supported: provider !== 'codex' || codexSupported(version) }
}
