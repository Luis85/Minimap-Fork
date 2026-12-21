/**
 * Die Abweichungen je Weg in `userData/cli-calls.json` (cli-aufrufe/08, ADR 0045), rein: lesen, ändern, zurücksetzen.
 *
 * Form: `paths.<weg>` mit `entries` (Richtlinieneinträge: geändert oder `absent`), `extra` (Zusatzargumente) und `env`
 * (Zusatzvariablen, optional `secret`); `profiles` kommt mit cli-aufrufe/29. Jeder Teil wird für sich gelesen
 * (Valibot) und mit denselben Regeln geprüft wie beim Speichern: Ein ungültiger Teil fällt weg und steht in `invalid`,
 * der Rest wirkt. Eine Abweichung für einen Weg oder Eintrag, den der Katalog nicht kennt oder der jetzt fest ist,
 * wirkt nicht und fällt beim nächsten Schreiben weg. Geschrieben wird nur `paths`; `programs` (cli-aufrufe/07) und
 * Unbekanntes bleiben.
 */
import * as v from 'valibot'
import { asObject, isRecord } from '../util/as-object'
import { CLI_CALL_PATHS, cliCallPath } from './catalog'
import { entryProblem, extraProblems, variableProblem } from './compose'
import type { CallPath, CallValue, CallValues, CliCallReason, ExtraVariable, PathOverrides } from './types'

export type StoredPaths = Readonly<Record<string, PathOverrides>>

/** Ein Teil, der nicht wirkt; ohne Werte, das Protokoll nennt nur Weg, Teil und Grund. */
export interface InvalidPathPart {
  path?: string
  part?: 'entries' | 'extra' | 'env'
  entry?: string
  reason: 'shape' | 'unknown-path' | 'unknown-entry' | CliCallReason
}

const callValue = v.union([
  v.literal('present'),
  v.literal('absent'),
  v.object({ value: v.string() }),
  v.object({ value: v.array(v.string()) })
])
const extraList = v.array(v.string())
const variable = v.object({ name: v.string(), value: v.string(), secret: v.optional(v.literal(true)) })

type Invalid = InvalidPathPart[]

function readEntries(pathId: string, stored: unknown, invalid: Invalid): CallValues | undefined {
  if (stored === undefined) return undefined
  if (!isRecord(stored)) return void invalid.push({ path: pathId, part: 'entries', reason: 'shape' })
  const entries: Record<string, CallValue> = {}
  for (const [id, value] of Object.entries(stored)) {
    if (!v.is(callValue, value)) {
      invalid.push({ path: pathId, part: 'entries', entry: id, reason: 'shape' })
      continue
    }
    const problem = entryProblem(pathId, id, value)
    if (problem) invalid.push({ path: pathId, part: 'entries', entry: id, reason: unknownEntry(problem) })
    else entries[id] = value
  }
  return Object.keys(entries).length ? entries : undefined
}

const unknownEntry = (problem: CliCallReason | 'unknown') => (problem === 'unknown' ? 'unknown-entry' : problem)

/** Zusatzargumente sind ein Teil: Ist eines ungültig, fällt die Liste weg, damit kein Wert ohne sein Flag bleibt. */
function readExtra(pathId: string, stored: unknown, invalid: Invalid): readonly string[] | undefined {
  if (stored === undefined) return undefined
  if (!v.is(extraList, stored)) return void invalid.push({ path: pathId, part: 'extra', reason: 'shape' })
  const problem = extraProblems(pathId, stored).find((reason) => reason !== undefined)
  if (problem) return void invalid.push({ path: pathId, part: 'extra', reason: problem })
  return stored.length ? stored : undefined
}

function readEnv(pathId: string, stored: unknown, invalid: Invalid): readonly ExtraVariable[] | undefined {
  if (stored === undefined) return undefined
  if (!Array.isArray(stored)) return void invalid.push({ path: pathId, part: 'env', reason: 'shape' })
  const kept: ExtraVariable[] = []
  for (const item of stored) {
    const problem = v.is(variable, item) ? variableProblem(item) : 'shape'
    if (problem) invalid.push({ path: pathId, part: 'env', reason: problem })
    else kept.push(item)
  }
  return kept.length ? kept : undefined
}

function readPath(pathId: string, stored: unknown, invalid: Invalid): PathOverrides | undefined {
  if (!cliCallPath(pathId)) return void invalid.push({ path: pathId, reason: 'unknown-path' })
  if (!isRecord(stored)) return void invalid.push({ path: pathId, reason: 'shape' })
  const entries = readEntries(pathId, stored['entries'], invalid)
  const extra = readExtra(pathId, stored['extra'], invalid)
  const env = readEnv(pathId, stored['env'], invalid)
  const read = { ...(entries && { entries }), ...(extra && { extra }), ...(env && { env }) }
  return Object.keys(read).length ? read : undefined
}

/** Liest `paths` aus dem Inhalt der Datei (ohne `version`); `undefined` heißt: keine Datei. */
export function readCliCallPaths(value: unknown): { paths: StoredPaths; invalid: InvalidPathPart[] } {
  const invalid: InvalidPathPart[] = []
  const stored = asObject(value)['paths']
  if (stored === undefined) return { paths: {}, invalid }
  if (!isRecord(stored)) return { paths: {}, invalid: [{ reason: 'shape' }] }
  const paths: Record<string, PathOverrides> = {}
  for (const [pathId, overrides] of Object.entries(stored)) {
    const read = readPath(pathId, overrides, invalid)
    if (read) paths[pathId] = read
  }
  return { paths, invalid }
}

/** Ohne leere Teile; ein Weg ohne Abweichung ist keiner. */
function compact(overrides: PathOverrides): PathOverrides | undefined {
  const { entries, extra, env } = overrides
  const read = {
    ...(entries && Object.keys(entries).length && { entries }),
    ...(extra?.length && { extra }),
    ...(env?.length && { env })
  }
  return Object.keys(read).length ? read : undefined
}

/**
 * Der Inhalt mit neuen Abweichungen der Wege, die `change` nennt (`undefined`: zurück zur Vorgabe). Die übrigen Wege
 * stehen danach so, wie sie gelesen wirken: Was nicht wirkt, fällt dabei weg.
 */
export function withPaths(
  content: unknown,
  change: (paths: StoredPaths) => Readonly<Record<string, PathOverrides | undefined>>
): Record<string, unknown> {
  const { paths: _old, ...rest } = asObject(content)
  const current = readCliCallPaths(content).paths
  const merged: Record<string, PathOverrides> = {}
  for (const [pathId, overrides] of Object.entries({ ...current, ...change(current) })) {
    const kept = overrides && compact(overrides)
    if (kept) merged[pathId] = kept
  }
  return Object.keys(merged).length ? { ...rest, paths: merged } : rest
}

/** Eine Abweichung eines Eintrags ändern (`value`) oder zurücksetzen (`undefined`). */
export function withEntry(overrides: PathOverrides | undefined, id: string, value: CallValue | undefined) {
  const { [id]: _old, ...others } = overrides?.entries ?? {}
  return { ...overrides, entries: value === undefined ? others : { ...others, [id]: value } }
}

/** Die Wege eines Anbieters, für „Alle zurücksetzen“. */
export const pathsOf = (provider: CallPath['provider']): string[] =>
  CLI_CALL_PATHS.filter((path) => path.provider === provider).map((path) => path.id)
