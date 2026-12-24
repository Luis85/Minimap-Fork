/** Die Striche eines Whiteboards als Pfade und was beim Ziehen aus der Maus wird (app-whiteboards/02). */
import type { Stroke, StrokeTool } from '../../../shared/whiteboard/board'

type Points = readonly number[]

export interface Point {
  x: number
  y: number
}

/** So weit in Pixeln darf ein Klick zittern, ohne ein Strich zu sein. */
const JITTER = 4

const at = (points: Points, index: number): string => `${points[index] ?? 0},${points[index + 1] ?? 0}`

/** Der Stift: geglättet über die Mittelpunkte. */
function penPath(points: Points): string {
  let path = `M${at(points, 0)}`
  for (let i = 2; i < points.length - 2; i += 2) {
    const x = ((points[i] ?? 0) + (points[i + 2] ?? 0)) / 2
    const y = ((points[i + 1] ?? 0) + (points[i + 3] ?? 0)) / 2
    path += ` Q${at(points, i)} ${x},${y}`
  }
  return `${path} L${at(points, points.length - 2)}`
}

/** Der Pfeil: eine Gerade vom Anfang zum Ende mit offener Spitze. */
function arrowPath(points: Points): string {
  const [x1 = 0, y1 = 0] = points
  const x2 = points.at(-2) ?? 0
  const y2 = points.at(-1) ?? 0
  const angle = Math.atan2(y2 - y1, x2 - x1)
  const size = Math.min(18, Math.hypot(x2 - x1, y2 - y1) / 2)
  const wing = (turn: number): string => `${x2 - size * Math.cos(angle + turn)},${y2 - size * Math.sin(angle + turn)}`
  return `M${x1},${y1} L${x2},${y2} M${wing(0.5)} L${x2},${y2} L${wing(-0.5)}`
}

export const strokePath = ({ tool, points }: Pick<Stroke, 'tool' | 'points'>): string =>
  tool === 'arrow' ? arrowPath(points) : penPath(points)

/** Der Strich nach einer Bewegung der Maus: Der Stift sammelt Punkte, der Pfeil kennt nur Anfang und Ende. */
export const extended = (tool: StrokeTool, points: Points, to: Point): number[] => [
  ...(tool === 'arrow' ? points.slice(0, 2) : points),
  to.x,
  to.y
]

/** Lang genug für einen Strich? Ein Klick oder Doppelklick hinterlässt nichts. */
export const longEnough = (points: Points): boolean =>
  points.some((value, index) => Math.abs(value - (points[index % 2] ?? 0)) > JITTER)
