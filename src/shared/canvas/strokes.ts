/**
 * Freihandstriche eines Boards unter `metadata.minimap.strokes` (whiteboard-canvas/03, Spec
 * Entscheidungen 35 und 41). Ein Strich trägt seine Punkte (`points`: x, y, x, y … in Canvas-
 * Koordinaten) und seinen eigenen Stil; ein Werkzeugwechsel ändert also keinen gezeichneten Strich.
 * Fehlt ein Stilfeld (ältere Striche), gilt der Standard. Rein: neue Dokumente, die Eingabe bleibt.
 * Bearbeitet wird die rohe Liste: Unbekannte Felder und unlesbare Einträge bleiben stehen.
 */
import * as v from 'valibot'
import { isRecord } from '../util/as-object'
import { newId } from './edit'
import { boardEntry, extensionWritable, withBoardEntry } from './minimap-extension'
import type { CanvasDoc } from './model'

export const STROKE_TOOLS = ['pen', 'brush', 'marker'] as const
export type StrokeTool = (typeof STROKE_TOOLS)[number]
/** Rund, flach, auslaufend, schräg. */
export const STROKE_TIPS = ['round', 'flat', 'taper', 'chisel'] as const
export type StrokeTip = (typeof STROKE_TIPS)[number]

export const STROKE_WIDTH = { min: 1, max: 32 } as const
export const STROKE_OPACITY = { min: 10, max: 100 } as const

/** Ein lesbarer Strich mit vollständigem Stil; `color` fehlt, wenn die Datei keine nennt. */
export interface Stroke {
  id: string
  points: number[]
  tool: StrokeTool | undefined
  color: string | undefined
  width: number
  opacity: number
  tip: StrokeTip
}

/** Was ein neuer Strich festhält. */
export interface StrokeInput {
  points: number[]
  tool: StrokeTool
  color: string
  width: number
  opacity: number
  tip: StrokeTip
}

const DEFAULT_WIDTH = 2
const raw = v.looseObject({
  id: v.pipe(v.string(), v.minLength(1)),
  points: v.pipe(v.array(v.pipe(v.number(), v.finite())), v.minLength(2)),
  tool: v.optional(v.unknown()),
  color: v.optional(v.unknown()),
  width: v.optional(v.unknown()),
  opacity: v.optional(v.unknown()),
  tip: v.optional(v.unknown())
})

const clamp = (value: number, range: { min: number; max: number }): number =>
  Math.min(range.max, Math.max(range.min, value))
const pick = <T extends string>(list: readonly T[], value: unknown): T | undefined => list.find((one) => one === value)
const numberOr = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback

/** Die rohe Liste der Striche; ohne Erweiterung leer. */
function rawStrokes(doc: CanvasDoc): unknown[] {
  const list = boardEntry(doc, 'strokes')
  return Array.isArray(list) ? list : []
}

/** Ein roher Eintrag als Strich, sonst `undefined`; fehlende oder fremde Stilwerte werden Standard. */
export function readStroke(entry: unknown): Stroke | undefined {
  const read = v.safeParse(raw, entry)
  if (!read.success) return undefined
  const { id, points, tool, color, width, opacity, tip } = read.output
  return {
    id,
    points: points.length % 2 === 0 ? points : points.slice(0, -1),
    tool: pick(STROKE_TOOLS, tool),
    color: typeof color === 'string' && color.trim() !== '' ? color : undefined,
    width: clamp(numberOr(width, DEFAULT_WIDTH), STROKE_WIDTH),
    opacity: clamp(numberOr(opacity, STROKE_OPACITY.max), STROKE_OPACITY),
    tip: pick(STROKE_TIPS, tip) ?? 'round'
  }
}

/** Die lesbaren Striche in Zeichenreihenfolge. */
export const strokesOf = (doc: CanvasDoc): Stroke[] => rawStrokes(doc).flatMap((entry) => readStroke(entry) ?? [])

const idOf = (entry: unknown): string | undefined =>
  isRecord(entry) && typeof entry['id'] === 'string' ? entry['id'] : undefined

/** Auf eine Nachkommastelle, damit die Datei nicht mit Rauschen wächst. */
const tenth = (value: number): number => Math.round(value * 10) / 10

/** Hängt einen Strich an; geschützte Erweiterung oder zu wenige Punkte: kein Strich, dasselbe Dokument. */
export function addStroke(doc: CanvasDoc, input: StrokeInput): { doc: CanvasDoc; id: string | undefined } {
  if (!extensionWritable(doc) || input.points.length < 2) return { doc, id: undefined }
  const list = rawStrokes(doc)
  const taken = new Set([...doc.nodes.map((n) => n.id), ...doc.edges.map((e) => e.id), ...list.flatMap(idOf)])
  const id = newId(taken)
  const points = input.points.slice(0, input.points.length - (input.points.length % 2)).map(tenth)
  const stroke = {
    id,
    tool: input.tool,
    points,
    color: input.color,
    width: clamp(Math.round(input.width), STROKE_WIDTH),
    opacity: clamp(Math.round(input.opacity), STROKE_OPACITY),
    tip: input.tip
  }
  return { doc: withBoardEntry(doc, 'strokes', [...list, stroke]), id }
}

/** Entfernt die Striche mit diesen IDs ganz; eine leere Liste fällt weg. */
export function removeStrokes(doc: CanvasDoc, ids: readonly string[]): CanvasDoc {
  const gone = new Set(ids)
  const list = rawStrokes(doc)
  const kept = list.filter((entry) => !gone.has(idOf(entry) ?? ''))
  if (kept.length === list.length) return doc
  return withBoardEntry(doc, 'strokes', kept.length > 0 ? kept : undefined)
}

/** Verschiebt die Striche mit diesen IDs; andere Felder bleiben, wie sie sind. */
export function moveStrokes(doc: CanvasDoc, ids: readonly string[], dx: number, dy: number): CanvasDoc {
  const chosen = new Set(ids)
  let moved = false
  const list = rawStrokes(doc).map((entry) => {
    const id = idOf(entry)
    if (id === undefined || !chosen.has(id) || !isRecord(entry) || !readStroke(entry)) return entry
    moved = true
    const points = (entry['points'] as number[]).map((value, index) => tenth(value + (index % 2 === 0 ? dx : dy)))
    return { ...entry, points }
  })
  return moved ? withBoardEntry(doc, 'strokes', list) : doc
}

/** Das umschließende Rechteck eines Strichs samt seiner halben Dicke. */
export function strokeBounds(stroke: Stroke): { x: number; y: number; width: number; height: number } {
  const xs = stroke.points.filter((_, index) => index % 2 === 0)
  const ys = stroke.points.filter((_, index) => index % 2 === 1)
  const half = stroke.width / 2
  const x = Math.min(...xs) - half
  const y = Math.min(...ys) - half
  return { x, y, width: Math.max(...xs) + half - x, height: Math.max(...ys) + half - y }
}
