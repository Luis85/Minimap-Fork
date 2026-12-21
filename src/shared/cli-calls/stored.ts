/**
 * Die Abweichungen je Weg in `userData/cli-calls.json` (cli-aufrufe/08, ADR 0045), rein: lesen, ändern, zurücksetzen.
 *
 * Form: `paths.<weg>` mit `entries` (Richtlinieneinträge: geändert oder `absent`), `extra` (Zusatzargumente) und `env`
 * (Zusatzvariablen, optional `secret`) und `profiles` (Abweichungen der Profilabbildung je Profil, cli-aufrufe/29,
 * geprüft in `profile-overrides.ts`). Jeder Teil wird für sich gelesen
 * (Valibot) und mit denselben Regeln geprüft wie beim Speichern: Ein ungültiger Teil fällt weg und steht in `invalid`,
 * der Rest wirkt. Eine Abweichung für einen Weg oder Eintrag, den der Katalog nicht kennt oder der jetzt fest ist,
 * wirkt nicht und fällt beim nächsten Schreiben weg. Geschrieben wird nur `paths`; `programs` (cli-aufrufe/07) und
 * Unbekanntes bleiben.
 */
import * as v from 'valibot'
import { asObject, isRecord } from '../util/as-object'
import { CLI_CALL_PATHS, cliCallPath } from './catalog'
import { entryProblem, extraProblems, variableProblem } from './compose'
import { profileEntryProblem } from './profile-overrides'
import {
  PROFILE_IDS,
  type CallPath,
  type CallValue,
  type CallValues,
  type CliCallReason,
  type ExtraVariable,
  type PathOverrides,
  type ProfileId,
  type ProfileOverrides
} from './types'

export type StoredPaths = Readonly<Record<string, PathOverrides>>

/** Ein Teil, der nicht wirkt; ohne Werte, das Protokoll nennt nur Weg, Teil und Grund. */
interface InvalidPathPart {
  path?: string
  part?: 'entries' | 'extra' | 'env' | 'profiles'
  /** Nur eine Kennung aus `PROFILE_IDS`; ein unbekanntes Profil steht ohne Namen da. */
  profile?: ProfileId
  entry?: string
  reason: 'shape' | 'unknown-path' | 'unknown-profile' | 'unknown-entry' | CliCallReason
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

const isProfile = (key: string): key is ProfileId => (PROFILE_IDS as readonly string[]).includes(key)

function readProfile(pathId: string, profile: ProfileId, stored: unknown, invalid: Invalid): CallValues | undefined {
  const where = { path: pathId, part: 'profiles', profile } as const
  if (!isRecord(stored)) return void invalid.push({ ...where, reason: 'shape' })
  const values: Record<string, CallValue> = {}
  for (const [entry, value] of Object.entries(stored)) {
    if (!v.is(callValue, value)) {
      invalid.push({ ...where, entry, reason: 'shape' })
      continue
    }
    const problem = profileEntryProblem(pathId, profile, entry, value)
    if (problem) invalid.push({ ...where, entry, reason: unknownEntry(problem) })
    else values[entry] = value
  }
  return Object.keys(values).length ? values : undefined
}

function readProfiles(pathId: string, stored: unknown, invalid: Invalid): ProfileOverrides | undefined {
  if (stored === undefined) return undefined
  if (!isRecord(stored)) return void invalid.push({ path: pathId, part: 'profiles', reason: 'shape' })
  const profiles: Partial<Record<ProfileId, CallValues>> = {}
  for (const [profile, values] of Object.entries(stored)) {
    if (!isProfile(profile)) invalid.push({ path: pathId, part: 'profiles', reason: 'unknown-profile' })
    else {
      const read = readProfile(pathId, profile, values, invalid)
      if (read) profiles[profile] = read
    }
  }
  return Object.keys(profiles).length ? profiles : undefined
}

function readPath(pathId: string, stored: unknown, invalid: Invalid): PathOverrides | undefined {
  if (!cliCallPath(pathId)) return void invalid.push({ path: pathId, reason: 'unknown-path' })
  if (!isRecord(stored)) return void invalid.push({ path: pathId, reason: 'shape' })
  const entries = readEntries(pathId, stored['entries'], invalid)
  const extra = readExtra(pathId, stored['extra'], invalid)
  const env = readEnv(pathId, stored['env'], invalid)
  const profiles = readProfiles(pathId, stored['profiles'], invalid)
  const read = {
    ...(entries && { entries }),
    ...(extra && { extra }),
    ...(env && { env }),
    ...(profiles && { profiles })
  }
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

/** Ohne leere Profile; `undefined`, wenn keines bleibt. */
function compactProfiles(profiles: ProfileOverrides | undefined): ProfileOverrides | undefined {
  const kept = Object.entries(profiles ?? {}).filter(([, values]) => values && Object.keys(values).length)
  return kept.length ? Object.fromEntries(kept) : undefined
}

/** Ohne leere Teile; ein Weg ohne Abweichung ist keiner. */
function compact(overrides: PathOverrides): PathOverrides | undefined {
  const { entries, extra, env } = overrides
  const profiles = compactProfiles(overrides.profiles)
  const read = {
    ...(entries && Object.keys(entries).length && { entries }),
    ...(extra?.length && { extra }),
    ...(env?.length && { env }),
    ...(profiles && { profiles })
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

/** Eine Abweichung der Profilabbildung ändern (`value`) oder zurücksetzen (`undefined`). */
export function withProfileEntry(
  overrides: PathOverrides | undefined,
  profile: ProfileId,
  entry: string,
  value: CallValue | undefined
): PathOverrides {
  const { [entry]: _old, ...others } = overrides?.profiles?.[profile] ?? {}
  const next = value === undefined ? others : { ...others, [entry]: value }
  return withProfile(overrides, profile, Object.keys(next).length ? next : undefined)
}

/** Die Abweichungen eines Profils setzen; `undefined` setzt das ganze Profil zurück. */
export function withProfile(
  overrides: PathOverrides | undefined,
  profile: ProfileId,
  values: CallValues | undefined
): PathOverrides {
  const { [profile]: _old, ...others } = overrides?.profiles ?? {}
  return { ...overrides, profiles: values === undefined ? others : { ...others, [profile]: values } }
}

/** Die Wege eines Anbieters, für „Alle zurücksetzen“. */
export const pathsOf = (provider: CallPath['provider']): string[] =>
  CLI_CALL_PATHS.filter((path) => path.provider === provider).map((path) => path.id)
