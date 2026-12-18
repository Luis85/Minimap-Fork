/**
 * Freihand auf der Fläche (whiteboard-canvas/03, Spec Entscheidung 41): wie ein Strich aussieht,
 * welche Striche ein Radierer trifft und womit Stift, Pinsel und Textmarker beginnen. Rein, ohne
 * Oberfläche: Ebene, laufender Strich, Vorschau der Palette und Knöpfe der Spitzen zeichnen dasselbe.
 */
import type { Stroke, StrokeTip, StrokeTool } from '../../../shared/canvas/strokes'

/** Die zehn Farben der Palette: Weiß, Schwarz, Blau, Türkis, Grün, Gelb, Orange, Rot, Rosa, Violett. */
export const INK_COLORS = [
  '#eef2fa',
  '#171c24',
  '#97baff',
  '#47d7c1',
  '#91d773',
  '#ffd15c',
  '#ff9555',
  '#ff747d',
  '#ef95cd',
  '#be99ff'
] as const

/** Die Einstellung eines Werkzeugs, wie ein neuer Strich sie übernimmt. */
export interface PenStyle {
  color: string
  width: number
  opacity: number
  tip: StrokeTip
}

export const PEN_PRESETS: Readonly<Record<StrokeTool, PenStyle>> = {
  pen: { tip: 'round', color: INK_COLORS[2], width: 4, opacity: 100 },
  brush: { tip: 'taper', color: INK_COLORS[3], width: 12, opacity: 100 },
  marker: { tip: 'flat', color: INK_COLORS[5], width: 22, opacity: 42 }
}

/** Was die Ebene für einen Strich zeichnet: einen Pfad mit Linie oder Fläche oder einen Punkt. */
export type InkShape =
  | { kind: 'line'; d: string; width: number; cap: 'round' | 'butt' }
  | { kind: 'area'; d: string }
  | { kind: 'dot'; cx: number; cy: number; r: number }

type Pair = [number, number]

function pairs(points: readonly number[]): Pair[] {
  const out: Pair[] = []
  for (let i = 0; i + 1 < points.length; i += 2) out.push([points[i] ?? 0, points[i + 1] ?? 0])
  return out
}

const at = (p: Pair): string => `${round(p[0])},${round(p[1])}`
const round = (value: number): number => Math.round(value * 100) / 100

/** Halbe Breite an Punkt `i` von `count`: auslaufend dünn an den Enden, schräg überall gleich. */
function radius(width: number, tip: StrokeTip, i: number, count: number): number {
  if (tip === 'chisel') return width / 2
  const ratio = count > 1 ? i / (count - 1) : 0
  return (width / 2) * Math.min(1, 0.24 + ratio * 5, 0.09 + (1 - ratio) * 4)
}

/** Auslaufend und schräg: eine Fläche aus beiden Rändern des Strichs. */
function area(list: Pair[], width: number, tip: StrokeTip): InkShape {
  const left: Pair[] = []
  const right: Pair[] = []
  list.forEach(([x, y], i) => {
    const a = list[Math.max(0, i - 1)] ?? [x, y]
    const z = list[Math.min(list.length - 1, i + 1)] ?? [x, y]
    const length = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1
    const r = radius(width, tip, i, list.length)
    const dx = r * (tip === 'chisel' ? -0.42 : (z[1] - a[1]) / length)
    const dy = r * (tip === 'chisel' ? 0.91 : (a[0] - z[0]) / length)
    left.push([x + dx, y + dy])
    right.push([x - dx, y - dy])
  })
  const outline = [...left, ...right.reverse()]
  return { kind: 'area', d: `M${outline.map(at).join(' L')}Z` }
}

/** Rund und flach: eine geglättete Linie über die Mittelpunkte. */
function line(list: Pair[], width: number, tip: StrokeTip): InkShape {
  const first = list[0] ?? [0, 0]
  let d = `M${at(first)}`
  for (let i = 1; i < list.length - 1; i++) {
    const p = list[i] ?? first
    const z = list[i + 1] ?? p
    d += ` Q${at(p)} ${at([(p[0] + z[0]) / 2, (p[1] + z[1]) / 2])}`
  }
  d += ` L${at(list.at(-1) ?? first)}`
  return { kind: 'line', d, width, cap: tip === 'flat' ? 'butt' : 'round' }
}

/** Die Form eines Strichs aus Punkten und Stil. */
export function inkShape(points: readonly number[], style: Pick<PenStyle, 'width' | 'tip'>): InkShape {
  const list = pairs(points)
  const first = list[0]
  if (!first) return { kind: 'dot', cx: 0, cy: 0, r: 0 }
  if (list.length === 1) return { kind: 'dot', cx: first[0], cy: first[1], r: style.width / 2 }
  return style.tip === 'taper' || style.tip === 'chisel'
    ? area(list, style.width, style.tip)
    : line(list, style.width, style.tip)
}

/** Eine Welle für die Vorschau der Palette, in einer Fläche von 268 × 50. */
export const SAMPLE_POINTS: readonly number[] = Array.from({ length: 61 }, (_, i) => [
  14 + i * 4,
  25 + 8 * Math.sin(i / 6)
]).flat()

/** Ein kurzer Strich für die Knöpfe der Spitzen, in einer Fläche von 40 × 14. */
export const TIP_POINTS: readonly number[] = [6, 7, 15, 7, 24, 7, 34, 7]

/** Abstand eines Punkts zur Strecke a–b. */
function segmentDistance(p: Pair, a: Pair, b: Pair): number {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const length = dx * dx + dy * dy
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length))
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))
}

/** Trifft ein Punkt den Strich? `slack` ist der Spielraum in Canvas-Einheiten über die halbe Dicke hinaus. */
export function hitsStroke(stroke: Stroke, point: Pair, slack: number): boolean {
  const list = pairs(stroke.points)
  const reach = stroke.width / 2 + slack
  if (list.length === 1 && list[0]) return Math.hypot(point[0] - list[0][0], point[1] - list[0][1]) <= reach
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1]
    const b = list[i]
    if (a && b && segmentDistance(point, a, b) <= reach) return true
  }
  return false
}

/**
 * Die Striche, die eine Radierbewegung von `from` nach `to` trifft, in Schritten von höchstens `step`,
 * damit schnelle Bewegungen nichts überspringen. Schon getroffene (`skip`) zählen nicht noch einmal.
 */
export function erasedBy(
  strokes: readonly Stroke[],
  from: Pair,
  to: Pair,
  opts: { step: number; slack: number; skip: ReadonlySet<string> }
): string[] {
  const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / Math.max(opts.step, 0.01)))
  const hit: string[] = []
  for (let i = 0; i <= steps; i++) {
    const p: Pair = [from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps]
    for (const stroke of strokes) {
      if (opts.skip.has(stroke.id) || hit.includes(stroke.id)) continue
      if (hitsStroke(stroke, p, opts.slack)) hit.push(stroke.id)
    }
  }
  return hit
}

/** Ob ein neuer Punkt weit genug vom letzten liegt, um ihn aufzunehmen (in Canvas-Einheiten). */
export function farEnough(points: readonly number[], next: Pair, min: number): boolean {
  const x = points.at(-2)
  const y = points.at(-1)
  return x === undefined || y === undefined || Math.hypot(next[0] - x, next[1] - y) >= min
}
