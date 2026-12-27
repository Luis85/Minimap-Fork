/**
 * Eine Akte, die sich als Ganzes nicht lesen lässt (native-pull-requests/29, E290): Sie steht trotzdem in der Liste, mit
 * Datei und Grund. Gezeigt sind höchstens Titel, Stufe und Beschreibung. Branch, Plattform und Blocker bleiben offen,
 * auch wenn sie dastehen: Sonst könnte der Eintrag mit einem fremden Pull Request zusammenfallen.
 *
 * Eine Akte darf auch anders heißen als `pr-…`, und im Ordner darf anderes liegen. Darum gibt es drei Fälle:
 * - Akte: Der Name ist der einer Akte, oder der Kopf nennt die Fassung oder die eigene ID. Sie steht in der Liste.
 * - Vielleicht eine: Die Datei ist leer, bricht im Kopf ab oder hat einen Kopf, der sich nicht ganz lesen lässt oder
 *   Felder einer Akte trägt. Sie zählt als nicht lesbar, steht aber nicht als beschädigte Akte da.
 * - Keine: eine README oder ein Text, der erkennbar etwas anderes ist.
 */
import * as v from 'valibot'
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
  file: string
}
type Head = NonNullable<ReturnType<typeof recordHead>>
/** Eine Datei, die sich nicht als Akte lesen ließ; `sure: false`: Sie kann eine sein, sagt es aber nicht. */
export interface Unread {
  item: PullRequest
  sure: boolean
}

/** So heißen die Akten der App und der Skills; bei jedem anderen Namen entscheidet der Inhalt. */
const isNamed = (id: string): boolean => /^(pr|\d+)-/.test(id)

/** Eine README erklärt den Ordner, auch in einer weiteren Sprache (`README.en`). */
const isReadme = (id: string): boolean => /^readme(?:\.[a-z-]+)?$/i.test(id)

/** Was in einem Text ohne lesbaren Kopf noch Kopf sein kann. In einem begonnenen ist `#` ohne Leerzeile davor ein Kommentar. */
const headPart = (text: string): string => text.split(/^---/.test(text) ? /\n\n#|^```/m : /^(?:#|```)/m, 1)[0] ?? ''

/** Ob eine Zeile die Fassung oder diese ID nennt; danach, in einer Anleitung, stünden sie erst unter einer Überschrift. */
function namesRecord(yaml: string, id: string): boolean {
  if (/^schema_version:/m.test(yaml)) return true
  return [...yaml.matchAll(/^id:[ \t]*(["']?)([\w.-]+)\1[ \t]*(?:#.*)?$/gm)].some(([, , named]) => named === id)
}

/** Ob die Datei leer ist oder im Kopf abbricht; nach einer Linie (`---`) und einer Leerzeile kommt Text. */
const breaksOff = (text: string): boolean =>
  /^-{0,3}$/.test(text.trim()) || (/^---[ \t]*\n(?!\n)/.test(text) && headPart(text) === text)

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
function headDamage({ fault, data, invalidNumber, invalidKey }: Head, yaml: string): RecordDamage {
  if (fault) return { kind: fault.kind, line: lineAt(yaml, fault.at) }
  const version = isRecord(data) ? data['schema_version'] : undefined
  if (typeof version === 'number' && version > 4) return { kind: 'newer-version' }
  const fieldInHead = invalidNumber ?? invalidKey
  if (fieldInHead) return { kind: 'not-valid', field: fieldInHead }
  const read = v.safeParse(recordSchema, data)
  if (read.success) return { kind: 'other-id' }
  const field = read.issues[0].path?.[0]?.key
  return { kind: 'not-valid', ...(typeof field === 'string' && { field }) }
}

/** Ob der gelesene Kopf zu einer Akte gehört; `undefined`, wenn er etwas anderes beschreibt, etwa eine Vorlage. */
function sureHead({ fault, data }: Head, yaml: string, id: string): boolean | undefined {
  const fields = isRecord(data) ? data : {}
  if ('schema_version' in fields || ('id' in fields && String(fields['id']) === id)) return true
  if (fault) return namesRecord(yaml, id)
  return ['id', 'stage', 'branch'].some((field) => field in fields) ? false : undefined
}

/** Dasselbe für einen Text ohne lesbaren Kopf; `yaml`: der Kopf, wenn er Anfang und Ende hat. */
function sureText(source: string, yaml: string | undefined, id: string): boolean | undefined {
  // Auch ohne Leerzeilen und BOM davor.
  const text = source.trimStart()
  if (namesRecord(yaml ?? headPart(text), id)) return true
  return yaml !== undefined || breaksOff(text) ? false : undefined
}

/** Was gegen einen Text mit Anfang und Ende des Kopfs spricht. */
const partsDamage = (yaml: string, head: Head | undefined): RecordDamage =>
  head ? headDamage(head, yaml) : { kind: yaml.length > MAX_HEAD + 1 ? 'too-large' : 'not-valid' }

/** Der Eintrag zu einem Text, den `parseRecord` nicht als diese Akte liest; `undefined`, wenn es keine ist. */
export function unreadRecord(source: string, place: Place): Unread | undefined {
  const { id } = place
  const text = source.replaceAll('\r\n', '\n')
  const parts = recordParts(text)
  const head = parts && recordHead(parts.yaml)
  const found = head ? sureHead(head, parts.yaml, id) : sureText(text, parts?.yaml, id)
  // In einer README zählt nur ein ganzer Kopf: Der Text darunter und ein leerer Anfang sagen nichts.
  if (isReadme(id) && !(head && found)) return undefined
  const sure = isNamed(id) || found
  if (sure === undefined) return undefined
  if (!parts) return { item: entry(place, { kind: 'no-head' }), sure }
  const fields = isRecord(head?.data) ? head.data : {}
  return { item: entry(place, partsDamage(parts.yaml, head), fields, parts.text), sure }
}

/**
 * Der Eintrag zu einer Datei, die sich nicht öffnen ließ. Was sie enthält, weiß niemand: Darum zählt sie als Akte, nur
 * nicht, wenn sie inzwischen fehlt, README heißt oder ein Ordner ist, der nicht einmal so heißt.
 */
export function unreadFile(reason: FileReason, place: Place): Unread | undefined {
  if (reason === 'missing' || isReadme(place.id) || (reason === 'not-a-file' && !isNamed(place.id))) return undefined
  return { item: entry(place, { kind: reason === 'too-large' ? 'too-large' : 'unreadable' }), sure: true }
}
