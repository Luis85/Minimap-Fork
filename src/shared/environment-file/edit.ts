/**
 * Schreibt die Felder von `ENVIRONMENT.md` (ADR 0038) zurück, ohne den Rest anzufassen: Text unter der
 * Frontmatter, unbekannte Schlüssel, Kommentare, Reihenfolge, BOM und Zeilenenden bleiben. Ersetzt werden nur die
 * geänderten Werte im Text (`patchYamlHead`). Dazu der Text einer neuen Datei. Rein, ohne Dateizugriff.
 */
import { splitHead } from '../frontmatter'
import { isRecord } from '../util/as-object'
import { readYamlHead } from '../yaml-head'
import { patchYamlHead } from '../yaml-write'
import { DOC_KEYS, ENVIRONMENT_VERSION, LIMITS, type EnvironmentFields, type FieldKey } from './model'

type Data = Record<string, unknown>

const isEmpty = (it: unknown): boolean => it === null || it === undefined || (Array.isArray(it) && it.length === 0)

/** Der neue Wert, `undefined` ohne einen. Ist schon jetzt keiner gesetzt, bleibt die Stelle, wie sie steht. */
const next = (now: unknown, value: unknown): unknown => (isEmpty(value) ? (isEmpty(now) ? now : undefined) : value)

/**
 * Der Abschnitt `docs` mit den Pfaden; ohne Einträge fällt er weg. Eines, das kein Abschnitt ist (leer oder ein Wort),
 * weicht den Pfaden, die der Nutzer setzt.
 */
function docsOf(now: unknown, paths: EnvironmentFields['docs']): Data | undefined {
  const docs: Data = isRecord(now) ? { ...now } : {}
  for (const key of DOC_KEYS) {
    const value = next(docs[key], paths[key])
    if (value !== undefined || key in docs) docs[key] = value
  }
  return Object.values(docs).some((value) => value !== undefined) ? docs : undefined
}

/**
 * Die Daten des Kopfs mit den Feldern. Felder in `keep` bleiben, wie sie stehen: ein ungültig gelesenes Feld, das der
 * Nutzer nicht gesetzt hat, löscht Minimap nicht.
 */
function withValues(data: Data, fields: EnvironmentFields, keep: readonly FieldKey[]): Data {
  const after: Data = { ...data }
  if (!('version' in after)) after['version'] = ENVIRONMENT_VERSION
  for (const key of ['name', 'backlog', 'whiteboards', 'setup'] as const) {
    if (fields[key] !== undefined && !keep.includes(key)) after[key] = next(after[key], fields[key])
  }
  if (!keep.includes('docs')) after['docs'] = docsOf(after['docs'], fields.docs)
  return after
}

/**
 * Der Text der Datei mit diesen Feldern. `undefined`, wenn ihre Frontmatter fehlt, sich nicht lesen lässt oder zu
 * groß würde: Dann schreibt Minimap nicht, damit nichts verloren geht.
 */
export function withFields(
  source: string,
  fields: EnvironmentFields,
  keep: readonly FieldKey[] = []
): string | undefined {
  const head = splitHead(source)
  const read = head && readYamlHead(head.yaml, { ignore: 'warnings' })
  if (!read || (read.data !== null && !isRecord(read.data))) return undefined
  const after = withValues(read.data ?? {}, fields, keep)
  return patchYamlHead(source, read, after, { ignore: 'warnings', maxLength: LIMITS.head })
}

/** Der Text einer neuen Datei: die Frontmatter mit den Feldern und ein Titel. */
export function newEnvironmentText(fields: EnvironmentFields, title: string): string {
  return `${withFields('---\n---\n', fields) ?? '---\n---\n'}\n# ${title}\n`
}
