/**
 * Die Prüfungen eines Whiteboards, dieselben für die Datei (`file.ts`) und den Vertrag (`contract/whiteboards.ts`).
 * Beide lesen Fremdes: die Datei von der Platte und die Anfrage der Seite.
 */
import * as v from 'valibot'
import type { Board } from './board'
import { whiteboardView } from './view'

/**
 * So viel trägt ein Whiteboard; `points` zählt die Zahlen aller Striche zusammen, `text` die Zeichen einer Notiz. Darüber
 * lehnen Lesen und Speichern mit `too-large` ab, statt etwas wegzulassen.
 */
export const BOARD_LIMITS = { strokes: 5_000, points: 400_000, notes: 1_000, text: 10_000 } as const

/** Grenzen statt `finite`: Das Manifest des Vertrags kennt keine Aktion `finite`. */
const position = v.pipe(v.number(), v.minValue(-1e7), v.maxValue(1e7))
const id = v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))

export const strokeSchema = v.pipe(
  v.object({
    id,
    tool: v.picklist(['pen', 'arrow']),
    points: v.pipe(
      v.array(position),
      v.minLength(4),
      v.check((points) => points.length % 2 === 0),
      v.readonly()
    ),
    // Die Farbe kommt aus einer fremden Datei ins SVG: nur Hexwerte, nie `url(…)`. Ohne `i`: Das Manifest kennt keine Schalter.
    color: v.pipe(v.string(), v.regex(/^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/))
  }),
  v.readonly()
)

/** Wie lang ihr Text sein darf, prüft `withinLimits`: Eine zu lange Notiz fällt nicht still weg. */
export const noteFields = { id, x: position, y: position, text: v.string() }

export const pageSchema = v.object({
  title: v.pipe(v.string(), v.maxLength(1_000)),
  view: v.exactOptional(whiteboardView)
})

export const withinLimits = ({ strokes, notes }: Board): boolean =>
  strokes.length <= BOARD_LIMITS.strokes &&
  notes.length <= BOARD_LIMITS.notes &&
  strokes.reduce((sum, { points }) => sum + points.length, 0) <= BOARD_LIMITS.points &&
  notes.every(({ text }) => text.length <= BOARD_LIMITS.text)

export const boardSchema = v.pipe(
  v.object({
    strokes: v.pipe(v.array(strokeSchema), v.readonly()),
    notes: v.pipe(v.array(v.pipe(v.object(noteFields), v.readonly())), v.readonly())
  }),
  v.readonly(),
  v.check(withinLimits)
)
