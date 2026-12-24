/**
 * Ein Whiteboard als `.canvas` (app-whiteboards/05, 06): Notizen sind Textknoten mit `minimap.kind: "sticky"`, Striche
 * stehen unter `metadata.minimap.strokes`, die Seite unter `metadata.minimap.page`. Gelesen wird mit Valibot, je Eintrag
 * für sich. Geschrieben wird in das rohe Objekt der Datei: Was das Whiteboard nicht kennt (Knoten und Kanten aus der
 * Canvas-Ansicht, fremde Striche, unbekannte Schlüssel), bleibt stehen. Rein, ohne Dateizugriff.
 */
import * as v from 'valibot'
import { stripBom } from '../text-shape'
import { isRecord } from '../util/as-object'
import { parsedOr } from '../util/lenient'
import { NOTE_SIZE, STROKE_WIDTH, type Board, type Note, type Stroke } from './board'
import type { WhiteboardPage } from './saved'
import { noteFields, pageSchema, strokeSchema, withinLimits } from './schema'
import { whiteboardView } from './view'

/** Die Fassung von `metadata.minimap`, die diese App liest und schreibt. */
const VERSION = 1

type Raw = Record<string, unknown>

const sticky = v.pipe(
  v.object({ ...noteFields, type: v.literal('text'), minimap: v.looseObject({ kind: v.literal('sticky') }) }),
  v.transform(({ id, x, y, text }): Note => ({ id, x, y, text }))
)

const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

/** Die lesbaren Einträge; von zweien mit derselben ID gilt der erste. */
function readable<T extends { id: string }>(schema: v.GenericSchema<unknown, T>, raw: unknown[]): T[] {
  const found = new Map<string, T>()
  for (const entry of raw) {
    const item = parsedOr(schema, entry)
    if (item && !found.has(item.id)) found.set(item.id, item)
  }
  return [...found.values()]
}

function canvasOf(text: string): Raw | undefined {
  try {
    const data: unknown = JSON.parse(stripBom(text))
    return isRecord(data) ? data : undefined
  } catch {
    return undefined
  }
}

const extensionOf = (canvas: Raw): Raw | undefined => {
  const metadata = canvas['metadata']
  return isRecord(metadata) && isRecord(metadata['minimap']) ? metadata['minimap'] : undefined
}

const isNewer = (extension: Raw | undefined): boolean =>
  typeof extension?.['version'] === 'number' && extension['version'] > VERSION

/** Die Seite; `view` fehlt, wenn die gespeicherte Ansicht nicht gilt. */
function pageOf(extension: Raw): WhiteboardPage | undefined {
  const raw = extension['page']
  if (!isRecord(raw)) return undefined
  const view = parsedOr(whiteboardView, raw['view'])
  return parsedOr(pageSchema, { title: raw['title'], ...(view && { view }) })
}

export type ReadWhiteboard =
  | { board: Board; page?: WhiteboardPage }
  | { reason: 'not-a-whiteboard' | 'newer-version' | 'too-large' }

/**
 * Liest den Text einer Datei; eine `.canvas` ohne die Erweiterung von Minimap ist kein Whiteboard, eines über
 * `BOARD_LIMITS` ist `too-large`.
 */
export function readWhiteboard(text: string): ReadWhiteboard {
  const canvas = canvasOf(text)
  const extension = canvas && extensionOf(canvas)
  if (isNewer(extension)) return { reason: 'newer-version' }
  if (!canvas || extension?.['version'] !== VERSION) return { reason: 'not-a-whiteboard' }
  const board = {
    strokes: readable<Stroke>(strokeSchema, listOf(extension['strokes'])),
    notes: readable(sticky, listOf(canvas['nodes']))
  }
  if (!withinLimits(board)) return { reason: 'too-large' }
  const page = pageOf(extension)
  return page ? { board, page } : { board }
}

const newStroke = ({ id, tool, points, color }: Stroke): Raw => ({
  id,
  tool,
  points: points.map(Math.round),
  color,
  width: STROKE_WIDTH
})

const newNote = ({ id, x, y, text }: Note): Raw => ({
  id,
  type: 'text',
  x: Math.round(x),
  y: Math.round(y),
  ...NOTE_SIZE,
  color: '3',
  text,
  minimap: { kind: 'sticky' }
})

const changedNote = (raw: Raw, { x, y, text }: Note): Raw => ({ ...raw, x: Math.round(x), y: Math.round(y), text })

interface Merged {
  list: unknown[]
  /** Die IDs, die auf dem Whiteboard gelöscht wurden. */
  removed: Set<string>
}

/** Die rohe Liste mit dem Stand des Whiteboards: Unlesbares bleibt, Gelöschtes geht, Neues kommt ans Ende. */
function merged<T extends { id: string }>(
  raw: unknown[],
  schema: v.GenericSchema<unknown, T>,
  mine: readonly T[],
  { create, change }: { create: (item: T) => Raw; change: (raw: Raw, item: T) => Raw }
): Merged {
  const left = new Map(mine.map((item) => [item.id, item]))
  const seen = new Set<string>()
  const removed = new Set<string>()
  const list = raw.flatMap((entry) => {
    const item = parsedOr(schema, entry)
    if (!item || seen.has(item.id) || !isRecord(entry)) return [entry]
    seen.add(item.id)
    const now = left.get(item.id)
    left.delete(item.id)
    if (now) return [change(entry, now)]
    removed.add(item.id)
    return []
  })
  return { list: [...list, ...Array.from(left.values(), create)], removed }
}

/** Kanten zu einer gelöschten Notiz gehen mit ihr, wie in der Canvas-Ansicht. */
const attached = (edge: unknown, removed: ReadonlySet<string>): boolean =>
  isRecord(edge) && [edge['fromNode'], edge['toNode']].some((node) => typeof node === 'string' && removed.has(node))

/**
 * Der Text der Datei mit diesem Whiteboard: in `current` hinein, ohne es (oder ohne lesbare Canvas darin) neu. `page`
 * ersetzt die genannte Seite, ohne Angabe bleibt sie. Eine Datei aus einer neueren Fassung schreibt diese App nicht.
 */
export function whiteboardText(
  board: Board,
  { current, page }: { current?: string | undefined; page?: WhiteboardPage | undefined } = {}
): { text: string } | { reason: 'newer-version' } {
  const canvas = (current !== undefined && canvasOf(current)) || {}
  const extension = extensionOf(canvas)
  if (isNewer(extension)) return { reason: 'newer-version' }
  const notes = merged(listOf(canvas['nodes']), sticky, board.notes, { create: newNote, change: changedNote })
  const strokes = merged<Stroke>(listOf(extension?.['strokes']), strokeSchema, board.strokes, {
    create: newStroke,
    change: (raw) => raw
  })
  const metadata = isRecord(canvas['metadata']) ? canvas['metadata'] : { version: '1.0-1.0' }
  const next = {
    ...canvas,
    nodes: notes.list,
    edges: listOf(canvas['edges']).filter((edge) => !attached(edge, notes.removed)),
    metadata: { ...metadata, minimap: { ...extension, version: VERSION, ...(page && { page }), strokes: strokes.list } }
  }
  return { text: JSON.stringify(next, null, '\t') }
}
