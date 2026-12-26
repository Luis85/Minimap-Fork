/**
 * Der Text einer Release-Datei nach dem Schreiben: eine Änderung an einer gelesenen Datei und eine neue Datei. Ob die
 * Werte taugen, entscheidet dasselbe Lesen wie sonst (`readRelease`) am fertigen Text. Rein, ohne Dateizugriff.
 */
import {
  MAX_RELEASE_BYTES,
  type NewRelease,
  type ReleaseChange,
  type ReleaseFields,
  type ReleaseWriteReason
} from './change'
import { withLastBreak } from '../yaml-write'
import { pendingChanges, withHeadValues, type HeadValue } from './edit'
import { RELEASE_SCHEMA, type ReadRelease, type ReleaseField, type ReleaseProblem } from './model'
import { fitsReleaseNotes, withReleaseNotes } from './notes'
import { READING, readRelease, readReleaseHead, releaseOf, type ReleaseHead } from './read'
import { isReleaseVersion, releaseFileName } from './version'

type Written = { readonly text: string } | { readonly reason: ReleaseWriteReason }

/** Wie jedes Feld in der Datei heißt. */
const KEYS: Record<keyof ReleaseFields, ReleaseField> = {
  name: 'name',
  plannedReleaseDate: 'planned_release_date',
  releaseDate: 'release_date',
  status: 'status',
  scope: 'scope',
  shipped: 'shipped',
  criteria: 'criteria',
  followUps: 'follow_ups'
}

/** Die geänderten Felder mit ihrem Schlüssel und Wert in der Datei. */
function headValues({ scope, criteria, ...fields }: ReleaseChange['fields']): [ReleaseField, HeadValue][] {
  const values: { [K in keyof ReleaseFields]?: HeadValue | null | undefined } = {
    ...fields,
    scope: scope?.map(({ kind, id }) => ({ [kind]: id })),
    criteria: criteria?.map((one) => ({ ...one }))
  }
  return (Object.keys(KEYS) as (keyof ReleaseFields)[]).flatMap((field) => {
    const value = values[field]
    return value === undefined ? [] : [[KEYS[field], value ?? '']]
  })
}

/** Ob jeder Schlüssel, der nicht geändert wurde, noch denselben Wert hat wie in der Datei `source`. */
function keepsOthers(source: string, before: ReleaseHead, after: ReleaseHead, changed: readonly string[]): boolean {
  const others = (data: ReleaseHead['data']): string =>
    JSON.stringify(Object.entries(data).filter(([key]) => !changed.includes(key)))
  const left = others(after.data)
  return left === others(before.data) || left === others(withLastBreak(source, READING, before.data, before.data))
}

/**
 * Die Datei mit den neuen Werten in der Frontmatter, geschrieben und wieder gelesen; BOM, Linien und alles darunter
 * bleiben. Beim Veröffentlichen steht auch ein leeres `shipped` da: Nichts ausgeliefert ist eine Aussage, ein fehlender
 * Schlüssel nicht.
 */
function withHead(
  source: string,
  before: ReleaseHead,
  values: readonly [ReleaseField, HeadValue][]
): { text: string; head: ReleaseHead } | { reason: ReleaseWriteReason } {
  const releasing = values.some(([key, value]) => key === 'status' && value === 'released')
  const changes = pendingChanges(
    before.data,
    values.map(([key, value]) => ({ key, value, explicit: releasing && key === 'shipped' }))
  )
  if (changes.length === 0) return { text: source, head: before }
  const text = withHeadValues(source, before, changes)
  if (text === undefined) return { reason: 'invalid-file' }
  const head = readReleaseHead(text)
  if ('reason' in head) return { reason: 'invalid-fields' }
  const changed = changes.map(({ key }) => key)
  return keepsOthers(source, before, head, changed) && pendingChanges(head.data, changes).length === 0
    ? { text, head }
    : { reason: 'invalid-file' }
}

const problemsOf = (read: ReadRelease): readonly ReleaseProblem[] =>
  read.state === 'partly-invalid' ? read.problems : []

/** Ob der neue Text taugt: lesbar, kein Problem an einem geänderten Feld und keines, das es vorher nicht gab. */
function accepted(before: ReadRelease, after: ReadRelease, changed: readonly ReleaseField[]): boolean {
  if (after.state === 'invalid') return false
  const known = new Set(problemsOf(before).map((problem) => JSON.stringify(problem)))
  return problemsOf(after).every((problem) => !changed.includes(problem.field) && known.has(JSON.stringify(problem)))
}

const fits = (text: string): boolean => new TextEncoder().encode(text).length <= MAX_RELEASE_BYTES

/** Der Text der Datei `current` nach `change`, oder warum Minimap sie nicht schreibt. Den Stand prüft der Aufrufer. */
export function changedRelease(current: string, change: Omit<ReleaseChange, 'hash'>): Written {
  const { fileName, fields, releaseNotes } = change
  const head = readReleaseHead(current)
  if ('reason' in head) return { reason: 'invalid-file' }
  const before = releaseOf(fileName, head)
  if (before.state === 'invalid') return { reason: 'invalid-file' }
  const values = headValues(fields)
  const changed = values.map(([key]) => key)
  if (before.release.status === 'released' && changed.some((key) => key !== 'follow_ups')) return { reason: 'released' }
  if (releaseNotes !== undefined && !fitsReleaseNotes(releaseNotes)) return { reason: 'invalid-fields' }
  const next = withHead(current, head, values)
  if ('reason' in next) return next
  if (!accepted(before, releaseOf(fileName, next.head), changed)) return { reason: 'invalid-fields' }
  let { text } = next
  if (releaseNotes !== undefined) {
    const bodyAt = text.length - before.release.body.length
    text = withReleaseNotes(text, bodyAt, releaseNotes, text.includes('\r\n') ? '\r\n' : '\n')
  }
  return fits(text) ? { text } : { reason: 'invalid-fields' }
}

/** Der Text eines neuen Releases: geplant, mit leerem Umfang und einer Überschrift. */
export function newRelease({ version, name, plannedReleaseDate }: NewRelease): Written {
  if (!isReleaseVersion(version)) return { reason: 'invalid-version' }
  const title = (name ?? '').trim().replace(/\s+/g, ' ')
  const values: [ReleaseField, HeadValue][] = [
    ['version', version],
    ['name', title],
    ['planned_release_date', plannedReleaseDate ?? ''],
    ['release_date', ''],
    ['status', 'planned']
  ]
  const lines = values.map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
  const head = [`schema_version: ${RELEASE_SCHEMA}`, ...lines, 'scope: []'].join('\n')
  const text = `---\n${head}\n---\n\n# ${title ? `${version}: ${title}` : version}\n`
  return readRelease(releaseFileName(version), text).state === 'valid' ? { text } : { reason: 'invalid-fields' }
}
