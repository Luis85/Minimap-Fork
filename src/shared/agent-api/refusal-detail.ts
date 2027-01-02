/**
 * Die Einzelheit einer Ablehnung (agenten-zugriff/30, ADR 0047): was neben dem Grund zu korrigieren ist, in
 * geschlossener Form. Rein: kein Node, kein Electron.
 *
 * In der App gilt die Form streng (`RefusalDetail`). Von der Tür gelesen (`readRefusalDetail`) fällt jedes Feld weg,
 * das diese Fassung nicht lesen kann: Eine neuere App darf eine neue Regel nennen, ohne dass der Grund verloren geht.
 */
import type { Messages } from '../i18n'
import * as v from 'valibot'
import { FILE_REASONS, type FileReason } from '../file-problem'
import { publicationReportSchema, type PublicationReport } from '../interactions/publication-report'
import { INPUT_RULES, type InputRule } from '../interactions/reasons'
import { isRecord } from '../util/as-object'

/** Die Datei, an der ein Schreiben scheiterte (workflow-board/72), mit Pfaden relativ zur Umgebung. */
interface RefusedFile {
  reason: FileReason
  entry: string
  /** Was beim Anlegen schon entstanden war und stehen blieb: Ordner und die Spezifikation eines neuen Features. */
  left?: string[]
  /** Wie viele Dateien derselbe Aufruf davor schon geändert hatte, etwa Tickets beim Einstellen (workflow-board/80). */
  done?: number
}

/** Speichermeldungen, die der Editor des Besitzers als Schlüssel erhält (dateien/94). */
export const SAVE_KEYS = [
  'outside',
  'linkOutside',
  'linkMissing',
  'folderGone',
  'noPermission',
  'readOnly',
  'diskFull',
  'notSaved',
  'isFolder',
  'existsNow',
  'invalidInput',
  'notAFile',
  'changed',
  'tooLarge'
] as const satisfies readonly (keyof Messages['failures']['save'])[]

/** Was an einem abgelehnten Aufruf zu korrigieren ist; nie der gesendete Wert. */
export interface RefusalDetail {
  /** Bereits angelegter Worktree nach einem abgewiesenen Start. */
  worktree?: string
  /** JSON-Pointer auf das Feld der Eingabe. */
  path?: string
  /** Die verletzte Regel. */
  rule?: InputRule
  /** Der Abschnitt der Dokumentation, der die Eingabe beschreibt. */
  docs?: string
  /** Der Bericht der Veröffentlichungsprüfung. */
  check?: PublicationReport
  /** Woran ein Schreiben scheiterte; nur zu einer Datei, die der Aufrufer sehen darf. */
  /** Der Port kennt den Grund, aber kein eindeutiges Ziel, etwa bei der Bildablage. */
  fileReason?: FileReason
  save?: (typeof SAVE_KEYS)[number]
  file?: RefusedFile
}

const text = v.pipe(v.string(), v.maxLength(1_024))
const fields = {
  worktree: text,
  path: text,
  rule: v.picklist(INPUT_RULES),
  docs: text,
  check: publicationReportSchema,
  fileReason: v.picklist(FILE_REASONS),
  save: v.picklist(SAVE_KEYS),
  file: v.object({
    reason: v.picklist(FILE_REASONS),
    entry: v.string(),
    left: v.exactOptional(v.array(v.string())),
    done: v.exactOptional(v.number())
  })
}

/**
 * Die Form für `outputSchema`: Regel, Bericht und Datei nur grob, damit `tools/list` nicht je Werkzeug das ganze Schema des
 * Berichts trägt.
 */
export const publishedDetailSchema = v.object({
  worktree: v.optional(v.string()),
  path: v.optional(v.string()),
  rule: v.optional(v.string()),
  docs: v.optional(v.string()),
  check: v.optional(v.record(v.string(), v.unknown())),
  fileReason: v.optional(v.string()),
  save: v.optional(v.string()),
  file: v.optional(v.record(v.string(), v.unknown()))
})

/** Die lesbaren Felder einer fremden Einzelheit, oder `undefined`, wenn keines bleibt. */
export function readRefusalDetail(value: unknown): RefusalDetail | undefined {
  if (!isRecord(value)) return undefined
  const read = Object.entries(fields).flatMap(([name, schema]) => {
    const field = v.safeParse(schema, value[name])
    return field.success ? [[name, field.output] as const] : []
  })
  return read.length > 0 ? (Object.fromEntries(read) as RefusalDetail) : undefined
}

/** Grund und, wenn es eine gibt, Einzelheit: die Felder, die jede Form der Antwort gemeinsam trägt. */
export function refusalFields<R extends string>({
  reason,
  detail
}: {
  reason: R
  detail?: RefusalDetail | undefined
}): {
  reason: R
  detail?: RefusalDetail
} {
  return detail === undefined ? { reason } : { reason, detail }
}
