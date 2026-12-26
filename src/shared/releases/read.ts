/**
 * Liest den Text einer Release-Datei mit Valibot, jedes Feld und jeden Eintrag für sich (D11): Was nicht taugt, gilt
 * als nicht gesetzt und steht in `problems`, das Übrige bleibt. Unbekannte Schlüssel bleiben unbeachtet. Rein, ohne
 * Dateizugriff.
 */
import * as v from 'valibot'
import { Lexer } from 'yaml'
import { splitHead } from '../frontmatter'
import { isRecord } from '../util/as-object'
import { readYamlHead, repeatsOrderedKey } from '../yaml-head'
import {
  RELEASE_SCHEMA,
  RELEASE_STATUSES,
  type ReadRelease,
  type Release,
  type ReleaseCriterion,
  type ReleaseField,
  type ReleaseInvalidReason,
  type ReleaseProblem
} from './model'
import { releaseDay, releaseText, scopeEntry, ticketId } from './values'
import { isReleaseVersion, versionOfFile } from './version'

/** So viele Zeichen darf die Frontmatter haben; darüber gilt die Datei als nicht lesbar. */
export const MAX_RELEASE_HEAD = 256 * 1024
/**
 * So viele Zeichenfolgen (Wörter, Satzzeichen, Lücken) darf das YAML darin haben: Nach ihnen, nicht nach der Länge
 * richtet sich, wie lange der Leser braucht. Ein Eintrag im Umfang hat acht; die größte echte Datei hat 641.
 */
export const MAX_RELEASE_TOKENS = 30_000

const status = v.picklist(RELEASE_STATUSES)
const list = v.array(v.unknown())

/** Mit `ticket` oder `done`, nie mit beiden; ohne beide ist das Kriterium offen (Festlegung 10). */
const criterion = v.pipe(
  v.object({ title: releaseText, ticket: v.nullish(ticketId), done: v.nullish(v.boolean()) }),
  v.check(({ ticket, done }) => typeof ticket !== 'string' || typeof done !== 'boolean'),
  v.transform(({ title, ticket, done }): ReleaseCriterion =>
    typeof ticket === 'string' ? { title, ticket } : { title, done: done ?? false }
  )
)

/** Unbekannte Tags hält das Lesen aus; sie bleiben beim Schreiben stehen. */
export const READING = { ignore: 'warnings', maxLength: MAX_RELEASE_HEAD } as const

/** Ob das YAML höchstens `MAX_RELEASE_TOKENS` Zeichenfolgen hat; hört auf, sobald es mehr sind. */
function fitsTokens(yaml: string): boolean {
  let tokens = 0
  for (const _ of new Lexer().lex(yaml)) if (++tokens > MAX_RELEASE_TOKENS) return false
  return true
}

/** Die gelesene Frontmatter einer Release-Datei. */
export interface ReleaseHead extends Pick<NonNullable<ReturnType<typeof readYamlHead>>, 'document' | 'skipped'> {
  readonly data: Record<string, unknown>
  readonly body: string
}

/** Die Frontmatter, oder warum nicht. Was `readYamlHead` ablehnt, gilt als ungültiges YAML. */
export function readReleaseHead(source: string): ReleaseHead | { reason: ReleaseInvalidReason } {
  const head = splitHead(source)
  if (!head) return { reason: 'no-frontmatter' }
  if (head.yaml.length > MAX_RELEASE_HEAD || !fitsTokens(head.yaml)) return { reason: 'unreadable' }
  const read = readYamlHead(head.yaml, READING)
  if (!read || repeatsOrderedKey(read.document)) return { reason: 'invalid-yaml' }
  // Eine leere Frontmatter ergibt `null`.
  const data = read.data ?? {}
  return isRecord(data) ? { ...read, data, body: head.body } : { reason: 'invalid-yaml' }
}

/** Liest Felder aus `data` und sammelt, was nicht taugt. */
function fieldReader(data: Record<string, unknown>) {
  const problems: ReleaseProblem[] = []

  /** Fehlt das Feld oder ist es leer (`release_date: ""`), ist es nicht gesetzt und kein Problem. */
  function field<T>(key: ReleaseField, schema: v.GenericSchema<unknown, T>): T | undefined {
    const value = data[key]
    if (value === undefined || value === null || value === '') return undefined
    const parsed = v.safeParse(schema, value)
    if (parsed.success) return parsed.output
    problems.push({ field: key, problem: 'invalid' })
    return undefined
  }

  /** Eine Liste, jeder Eintrag für sich. */
  function entries<T>(key: ReleaseField, schema: v.GenericSchema<unknown, T>): T[] {
    return (field(key, list) ?? []).flatMap((value, entry) => {
      const parsed = v.safeParse(schema, value)
      if (parsed.success) return [parsed.output]
      problems.push({ field: key, problem: 'invalid-entry', entry })
      return []
    })
  }

  return { problems, field, entries }
}

/** Eine neuere Fassung weist `readRelease` als Ganzes ab; jeder andere fremde Wert ist nur ein ungültiges Feld. */
const schemaVersion = v.literal(RELEASE_SCHEMA)
const newerSchema = v.pipe(v.number(), v.gtValue(RELEASE_SCHEMA))

/** Alle Felder außer der Version, die schon geprüft ist. */
function fieldsOf(data: Record<string, unknown>, version: string, body: string) {
  const { problems, field, entries } = fieldReader(data)
  field('schema_version', schemaVersion)
  const release: Release = {
    version,
    name: field('name', releaseText),
    plannedReleaseDate: field('planned_release_date', releaseDay),
    releaseDate: field('release_date', releaseDay),
    status: field('status', status) ?? 'planned',
    scope: entries('scope', scopeEntry),
    shipped: entries('shipped', ticketId),
    criteria: entries('criteria', criterion),
    followUps: entries('follow_ups', ticketId),
    body
  }
  const reported = problems.some((one) => one.field === 'release_date')
  if (release.status === 'released' && release.releaseDate === undefined && !reported) {
    problems.push({ field: 'release_date', problem: 'missing' })
  }
  return { release, problems }
}

/** Das Release aus der gelesenen Frontmatter der Datei `fileName`. */
export function releaseOf(fileName: string, { data, body }: ReleaseHead): ReadRelease {
  if (v.is(newerSchema, data['schema_version'])) return { state: 'invalid', reason: 'newer-schema' }
  const version = data['version']
  if (!isReleaseVersion(version)) return { state: 'invalid', reason: 'invalid-version' }
  if (version !== versionOfFile(fileName)) return { state: 'invalid', reason: 'version-mismatch' }
  const { release, problems } = fieldsOf(data, version, body)
  return problems.length ? { state: 'partly-invalid', release, problems } : { state: 'valid', release }
}

/**
 * Liest eine Release-Datei.
 * @param fileName - Der Name mit `.md`, ohne Ordner; die Version muss ihm gleichen (D4).
 * @param source - Der Text der Datei; `undefined`, wenn sie sich nicht lesen ließ oder zu groß ist.
 */
export function readRelease(fileName: string, source: string | undefined): ReadRelease {
  if (source === undefined) return { state: 'invalid', reason: 'unreadable' }
  const head = readReleaseHead(source)
  return 'reason' in head ? { state: 'invalid', reason: head.reason } : releaseOf(fileName, head)
}
