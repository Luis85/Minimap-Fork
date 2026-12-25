/**
 * Eine Akte, die sich als Ganzes nicht lesen lässt (native-pull-requests/29, E290): Sie steht trotzdem in der Liste, mit
 * Datei und Grund. Gezeigt sind höchstens Titel, Stufe und Beschreibung. Branch, Plattform und Blocker bleiben offen,
 * auch wenn sie dastehen: Sonst könnte der Eintrag mit einem fremden Pull Request zusammenfallen.
 */
import * as v from 'valibot'
import type { EntryPath } from '../../shared/brands'
import type { FileReason } from '../../shared/file-problem'
import {
  lineAt,
  recordHead,
  recordParts,
  recordSchema,
  recordTexts,
  type RecordDamage
} from '../../shared/pull-request-record'
import { prStages, type PullRequest } from '../../shared/pull-requests'
import { isRecord } from '../../shared/util/as-object'
import { MAX_HEAD } from '../../shared/yaml-head'

/** Der Dateiname ohne Endung, unter dem eine Akte ihre ID führt, und ihr Ort. */
interface Place {
  id: string
  file: EntryPath
}
type Head = NonNullable<ReturnType<typeof recordHead>>

/** So heißen die Akten der App und der Skills; bei jedem anderen Namen entscheidet der Inhalt. */
const isNamed = (id: string): boolean => /^(pr|\d+)-/.test(id)

/**
 * Ob ein Text ohne Anfang oder Ende des Kopfs nach einer Akte aussieht: Er nennt die Fassung vor jeder Überschrift und
 * jedem Codeblock. Danach stünde sie auch in einer Anleitung.
 */
const looksLikeRecord = (source: string): boolean => /^schema_version:/m.test(source.split(/^(?:#|```)/m, 1)[0] ?? '')

const shownTitle = (title: unknown): string => (typeof title === 'string' ? title.trim() : '')

function entry(
  { id, file }: Place,
  damage: RecordDamage,
  fields: Record<string, unknown> = {},
  text = ''
): PullRequest {
  const stage = prStages.find((known) => known === fields['stage']) ?? null
  return {
    ...{ id, title: shownTitle(fields['title']) || id, description: recordTexts(text).body, stage },
    ...{ assignees: [], branch: null, base: null, worktree: null, contextId: null, platform: null },
    ...{ merged: false, closed: false, blockers: [], tickets: [], favorite: false, notes: [], approval: null },
    local: true,
    damage: { ...damage, file, unread: true }
  }
}

/** Was am gelesenen Kopf gegen eine Akte spricht: erst ein Fehler im YAML, dann Fassung, Schema und ID. */
function headDamage({ fault, data }: Head, yaml: string): RecordDamage {
  if (fault) return { kind: fault.kind, line: lineAt(yaml, fault.at) }
  const version = isRecord(data) ? data['schema_version'] : undefined
  if (typeof version === 'number' && version > 4) return { kind: 'newer-version' }
  const read = v.safeParse(recordSchema, data)
  if (read.success) return { kind: 'other-id' }
  const field = read.issues[0].path?.[0]?.key
  return { kind: 'not-valid', ...(typeof field === 'string' && { field }) }
}

/** Wie in den Skills: Nennt der Kopf weder Fassung noch diese ID, ist es keine Akte, etwa bei einer README. */
const isRecordHead = ({ fault, data }: Head, id: string): boolean =>
  fault !== undefined || (isRecord(data) && ('schema_version' in data || data['id'] === id))

/** Der Eintrag zu einem Text, den `parseRecord` nicht als diese Akte liest; `undefined`, wenn es keine ist. */
export function unreadRecord(source: string, place: Place): PullRequest | undefined {
  const { id } = place
  const parts = recordParts(source)
  const head = parts && recordHead(parts.yaml)
  if (!head) {
    if (!isNamed(id) && !looksLikeRecord(source)) return undefined
    if (!parts) return entry(place, { kind: 'no-head' })
    return entry(place, { kind: parts.yaml.length > MAX_HEAD + 1 ? 'too-large' : 'not-valid' }, {}, parts.text)
  }
  if (!isNamed(id) && !isRecordHead(head, id)) return undefined
  return entry(place, headDamage(head, parts.yaml), isRecord(head.data) ? head.data : {}, parts.text)
}

/**
 * Der Eintrag zu einer Datei, die sich nicht öffnen ließ. Was sie enthält, weiß niemand: Darum zählt sie als Akte, nur
 * nicht, wenn sie inzwischen fehlt oder ein Ordner ist, der nicht einmal so heißt.
 */
export function unreadFile(reason: FileReason, place: Place): PullRequest | undefined {
  if (reason === 'missing' || (reason === 'not-a-file' && !isNamed(place.id))) return undefined
  return entry(place, { kind: reason === 'too-large' ? 'too-large' : 'unreadable' })
}
