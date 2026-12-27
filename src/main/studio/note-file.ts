/**
 * Der Text einer Rückmeldung, `.minimap/studio/notes/an-<id>.md` (design-studio/15,
 * Spike 07 §1 und §2): Frontmatter in Snake-Case, gelesen mit Valibot, dazu der
 * Kommentar als Text. Fehlt `schema_version`, gilt Fassung 1; eine neuere
 * Fassung liest sich nur zur Anzeige und wird nie geschrieben. Ändern ersetzt nur
 * die geänderten Werte im Text (`patchYamlHead`): fremde Schlüssel und Kommentare
 * bleiben, die Revision steigt um 1, CRLF bleibt CRLF. Geschrieben wird nur, was
 * sich danach wieder gültig liest.
 */
import * as v from 'valibot'
import { Document, isMap } from 'yaml'
import type { Refused } from '../../shared/file-problem'
import { splitHead } from '../../shared/frontmatter'
import { isRecord } from '../../shared/util/as-object'
import { readYamlHead } from '../../shared/yaml-head'
import { patchYamlHead } from '../../shared/yaml-write'
import { noteParts } from '../../shared/studio/note-schema'
import {
  MAX_COMMENT,
  NOTE_REVIEWS,
  type Note,
  type NoteArea,
  type NotePreview,
  type NoteReview,
  type NoteTarget
} from '../../shared/studio/note'
import {
  hasConflictMarkers,
  loose,
  STUDIO_SCHEMA_VERSION,
  type StudioFileReason
} from '../../shared/studio/prototype-file'
import { MAX_PAGE_KEYS, MAX_TARGETS } from '../../shared/browser-marking'

type NoteRead = { kind: 'ok'; note: Note } | { kind: 'newer'; preview: NotePreview } | Refused<StudioFileReason>

/** Warum eine Änderung nicht geschrieben wird: die Gründe des Lesens, dazu `newer-version` und `too-large`. */
export type NotePatchReason = StudioFileReason | 'newer-version' | 'too-large'

const { id, text, length } = noteParts
const coordinate = v.pipe(v.number(), v.minValue(-1_000_000), v.maxValue(1_000_000))
const rect = { x: coordinate, y: coordinate, width: length, height: length }
/** Eine kanonische Route (S11): Pfad oder Hash-Route, ohne Query und Fragment. */
const route = v.pipe(
  v.string(),
  v.maxLength(2048),
  v.check((value) => value.startsWith('/') && !value.includes('?') && !value.includes('#'))
)

const targetSchema = v.object({
  ...noteParts.target,
  testid: v.optional(text(256)),
  html_id: v.optional(text(256)),
  box: v.optional(v.object(rect)),
  /** Fehlt in älteren Dateien: dann unbestätigt (Ticket 19). */
  confirmed: v.optional(v.literal(true))
})

const fileSchema = v.looseObject({
  schema_version: v.literal(STUDIO_SCHEMA_VERSION),
  id: id('an'),
  prototype: id('pr'),
  created_at: v.pipe(v.string(), v.isoTimestamp()),
  revision: v.pipe(v.number(), v.integer(), v.minValue(1)),
  route,
  viewport: v.object({ width: v.pipe(length, v.integer()), height: v.pipe(length, v.integer()) }),
  /** Was der Nutzer entscheidet; „Zugewiesen“ und die Zustellung leiten sich lokal ab (S5). */
  review: v.picklist(NOTE_REVIEWS),
  targets: v.optional(v.pipe(v.array(targetSchema), v.minLength(1), v.maxLength(MAX_TARGETS))),
  area: v.optional(v.object({ ...rect, scroll_y: v.optional(length) })),
  page_keys: v.optional(v.pipe(v.array(text(256)), v.maxLength(MAX_PAGE_KEYS))),
  body: v.pipe(v.string(), v.minLength(1), v.maxLength(MAX_COMMENT))
})

const previewSchema = v.object({
  schema_version: v.number(),
  id: loose(text(200)),
  prototype: loose(text(200)),
  created_at: loose(text(64)),
  revision: loose(v.number()),
  route: loose(text(2048)),
  body: loose(text(MAX_COMMENT))
})

/**
 * So lang kann der Kopf werden, den Minimap schreibt, in Zeichen: Route, acht Ziele und die Schlüssel der Seite dürfen
 * zusammen 207.520 Zeichen haben, in Anführungszeichen bis zum Doppelten. Was darüber liegt, etwa aus lauter
 * Steuerzeichen, schreibt `noteText` nicht.
 */
export const MAX_NOTE_HEAD = 430_000
/** So viele Bytes darf eine Rückmeldung haben: die Vorgabe von `readText`, mit der sie gelesen wird. */
const MAX_NOTE_BYTES = 1_000_000

interface Head extends Pick<NonNullable<ReturnType<typeof readYamlHead>>, 'document' | 'skipped'> {
  data: Record<string, unknown>
  body: string
}

/**
 * Frontmatter wie die Inbox: YAML-Core, eindeutige Schlüssel, keine Aliase und als Schlüssel höchstens flache
 * Sammlungen (`readYamlHead`). Auch für Aufträge (`handoff-file.ts`).
 */
export function headOf(source: string): Head | undefined {
  const head = splitHead(source)
  if (!head) return undefined
  const read = readYamlHead(head.yaml, { maxLength: MAX_NOTE_HEAD })
  if (!read || !isMap(read.document.contents) || !isRecord(read.data)) return undefined
  return { ...read, data: read.data, body: head.body.trim() }
}

const isNewer = (raw: Record<string, unknown>): boolean =>
  typeof raw['schema_version'] === 'number' && raw['schema_version'] > STUDIO_SCHEMA_VERSION

type FileTarget = v.InferOutput<typeof targetSchema>

function targetOf(target: FileTarget): NoteTarget {
  return {
    role: target.role,
    name: target.name,
    testId: target.testid,
    htmlId: target.html_id,
    tag: target.tag,
    classes: target.classes,
    ancestors: target.ancestors,
    path: target.path,
    box: target.box,
    confirmed: target.confirmed
  }
}

function noteOf(raw: v.InferOutput<typeof fileSchema>): Note {
  const area: NoteArea | undefined = raw.area && {
    x: raw.area.x,
    y: raw.area.y,
    width: raw.area.width,
    height: raw.area.height,
    scrollY: raw.area.scroll_y
  }
  return {
    id: raw.id,
    prototype: raw.prototype,
    createdAt: raw.created_at,
    revision: raw.revision,
    route: raw.route,
    viewport: { width: raw.viewport.width, height: raw.viewport.height },
    review: raw.review,
    targets: raw.targets?.map(targetOf),
    area,
    pageKeys: raw.page_keys,
    comment: raw.body
  }
}

/** Liest den Text einer Rückmeldung; eine Datei, die ausfällt, nennt ihren Grund. */
export function readNoteText(source: string): NoteRead {
  if (hasConflictMarkers(source)) return { reason: 'conflicted' }
  const head = headOf(source)
  return head ? noteOfHead(head) : { reason: 'invalid-format' }
}

function noteOfHead(head: Head): NoteRead {
  const raw = { schema_version: STUDIO_SCHEMA_VERSION, ...head.data, body: head.body }
  if (isNewer(raw)) {
    const preview = v.parse(previewSchema, raw)
    return {
      kind: 'newer',
      preview: {
        schemaVersion: preview.schema_version,
        id: preview.id,
        prototype: preview.prototype,
        createdAt: preview.created_at,
        revision: preview.revision,
        route: preview.route,
        comment: preview.body
      }
    }
  }
  const parsed = v.safeParse(fileSchema, raw)
  if (!parsed.success || (parsed.output.targets && parsed.output.area)) return { reason: 'invalid-fields' }
  return { kind: 'ok', note: noteOf(parsed.output) }
}

/** Ohne leere Felder: Die Datei nennt nur, was es gibt. */
function compact(fields: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined))
}

function targetFields(target: NoteTarget): Record<string, unknown> {
  return compact({
    role: target.role,
    name: target.name,
    testid: target.testId,
    html_id: target.htmlId,
    tag: target.tag,
    classes: target.classes?.length ? target.classes : undefined,
    ancestors: target.ancestors?.length ? target.ancestors.map((item) => compact({ ...item })) : undefined,
    path: target.path,
    box: target.box && { x: target.box.x, y: target.box.y, width: target.box.width, height: target.box.height },
    confirmed: target.confirmed
  })
}

/** Die Felder der Datei in fester Reihenfolge, Snake-Case; nie Nummer, Zustellung oder Aufnahme (S5, N14). */
function fileFields(note: Note): Record<string, unknown> {
  const { area } = note
  return compact({
    schema_version: STUDIO_SCHEMA_VERSION,
    id: note.id,
    prototype: note.prototype,
    created_at: note.createdAt,
    revision: note.revision,
    route: note.route,
    viewport: { width: note.viewport.width, height: note.viewport.height },
    review: note.review,
    targets: note.targets?.map(targetFields),
    area: area && compact({ x: area.x, y: area.y, width: area.width, height: area.height, scroll_y: area.scrollY }),
    page_keys: note.pageKeys?.length ? note.pageKeys : undefined
  })
}

const compose = (yaml: string, comment: string): string => `---\n${yaml}---\n\n${comment.trim()}\n`

/** Liest sich der Text als gültige Rückmeldung der Fassung, die die App schreibt, und ist er nicht zu groß? */
function readsValid(source: string): boolean {
  const read = readNoteText(source)
  return 'kind' in read && read.kind === 'ok' && Buffer.byteLength(source) <= MAX_NOTE_BYTES
}

/**
 * Der Text einer neuen Rückmeldung; `undefined`, wenn er sich nicht gültig
 * läse. Die App legt nur mit 1–8 Zielen oder einem Bereich an.
 */
export function noteText(note: Note): string | undefined {
  if ((note.targets?.length ?? 0) === 0 && !note.area) return undefined
  const document = new Document(fileFields(note), { schema: 'core' })
  const source = compose(document.toString({ lineWidth: 0 }), note.comment)
  return readsValid(source) ? source : undefined
}

/**
 * Was sich an einer Rückmeldung ändern lässt. `targets`: neu zugeordnete Ziele
 * (design-studio/19), mit den Schlüsseln der Seite, auf der zugeordnet wurde;
 * nur an einer Rückmeldung mit Zielen, nie an einem Bereich.
 */
export interface NotePatch {
  comment?: string | undefined
  review?: NoteReview | undefined
  targets?: NoteTarget[] | undefined
  pageKeys?: string[] | undefined
}

/** Die Felder der Datei, die sich ändern; `undefined` entfernt den Schlüssel. */
function changedFields({ review, targets, pageKeys }: NotePatch): Record<string, unknown> {
  return {
    ...(review !== undefined && { review }),
    ...(targets !== undefined && {
      targets: targets.map(targetFields),
      page_keys: pageKeys?.length ? pageKeys : undefined
    })
  }
}

/**
 * Der geänderte Text: der Kopf mit den geänderten Feldern, Revision + 1,
 * fremde Schlüssel und Kommentare bleiben, ebenso das Zeilenende. Eine neuere
 * Fassung oder eine ungültige Datei wird nie geschrieben, ebenso wenig ein
 * Ergebnis, das sich nicht gültig liest.
 */
export function patchNoteText(
  source: string,
  patch: NotePatch
): { text: string; revision: number } | Refused<NotePatchReason> {
  if (hasConflictMarkers(source)) return { reason: 'conflicted' }
  const head = headOf(source)
  if (!head) return { reason: 'invalid-format' }
  const read = noteOfHead(head)
  if ('reason' in read) return read
  if (read.kind === 'newer') return { reason: 'newer-version' }
  if (patch.targets && !read.note.targets) return { reason: 'invalid-fields' }
  const revision = read.note.revision + 1
  const data = { ...head.data, ...changedFields(patch), revision }
  const patched = patchYamlHead(source, head, data, { maxLength: MAX_NOTE_HEAD })
  const yaml = patched === undefined ? undefined : splitHead(patched)?.yaml
  const body = (patch.comment ?? read.note.comment).trim()
  // `patchYamlHead` hat den Kopf schon wieder gelesen, und er trägt genau `data`; geprüft sind noch die Felder.
  if (yaml === undefined || 'reason' in noteOfHead({ ...head, data, body })) return { reason: 'invalid-fields' }
  const written = compose(`${yaml}\n`, body)
  const text = source.includes('\r\n') ? written.replace(/\r?\n/g, '\r\n') : written
  if (hasConflictMarkers(text)) return { reason: 'invalid-fields' }
  return Buffer.byteLength(text) > MAX_NOTE_BYTES ? { reason: 'too-large' } : { text, revision }
}
