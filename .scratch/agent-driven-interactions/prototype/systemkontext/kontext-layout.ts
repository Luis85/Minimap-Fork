/**
 * Entwurf: das Layout des Systemkontexts. Das beschriebene System steht in der Mitte und ist so groß wie seine
 * Nachbarschaft: Personen stehen darüber, Systeme links und rechts. So trifft jede Verbindung das System gerade, keine
 * kreuzt eine andere und jede hat Platz für ihre Beschriftung. Verbindungen der Nachbarn untereinander laufen außen herum.
 *
 * Rein und deterministisch wie `shared/interactions/c4/layout.ts`; das Ergebnis passt in dessen `C4Layout`, damit die
 * Zeichnung in der App und das Bild dieselbe Anordnung zeigen.
 */
import type { C4Layout } from '@src/shared/interactions/c4/layout'
import type { C4Element, C4Relation } from '@src/shared/interactions/c4/model'
import type { C4ResolvedView } from '@src/shared/interactions/c4/resolve'
import type { C4Point } from '@src/shared/interactions/c4/route'
import { wrapText } from './text-umbruch'

type Edge = C4Layout['edges'][number]
type Box = C4Layout['boxes'][number]

/** Eine Verbindung mit umgebrochener Beschriftung; `upright`: Die Beschriftung steht neben einer senkrechten Linie. */
export interface ContextEdge extends Edge {
  upright: boolean
  action: string[]
  protocol: string[]
}

export interface ContextBox extends Box {
  focus: boolean
  label: string[]
  description: string[]
}

export interface ContextLayout extends Omit<C4Layout, 'boxes' | 'edges'> {
  boxes: ContextBox[]
  edges: ContextEdge[]
}

export const TEXT = { kind: 12, label: 16, body: 13, edge: 13, padX: 14, padY: 12 }
export const LINE = { kind: 18, label: 21, body: 18, edge: 17 }

const BOX = 230
const FOCUS = 260
const GUTTER = 200
const ROW_GAP = 24
const TOP_GAP = 92
const TOP_BOX_GAP = 40
const LABEL = { width: 152, height: 56 }
const LINK_ROW = 68
const LINK_COLUMN = 170
const MARGIN = 8
/** Äußere Bahnen: Abstand der ersten, einer Bahn ohne und einer mit Beschriftung (daneben oder darüber). */
const LANE = { first: 28, bare: 24, beside: 176, above: 64 }

type Side = 'top' | 'left' | 'right'
interface Neighbour {
  element: C4Element
  side: Side
  links: number[]
  texts: Pick<ContextBox, 'label' | 'description'>
  width: number
  height: number
}

function textsOf(element: C4Element, width: number) {
  const inner = width - 2 * TEXT.padX
  return {
    label: wrapText(element.label, inner, TEXT.label, 2, true),
    description: wrapText(element.description, inner, TEXT.body, 3)
  }
}

const textHeight = ({ label, description }: Pick<ContextBox, 'label' | 'description'>) =>
  2 * TEXT.padY + LINE.kind + label.length * LINE.label + 4 + description.length * LINE.body

/** Personen nach oben, Systeme mit nur eingehender Verbindung nach links, die übrigen gleichmäßig auf beide Seiten. */
function neighboursOf(shown: C4ResolvedView, scope: string): Neighbour[] {
  const linksOf = (id: string) =>
    shown.links.flatMap(({ relation: { from, to } }, index) =>
      (from === scope && to === id) || (from === id && to === scope) ? [index] : []
    )
  const others = shown.elements.map(({ element }) => element).filter(({ id }) => id !== scope)
  const systems = others.filter(({ kind }) => kind !== 'person')
  const onlyCalls = (id: string) => {
    const own = linksOf(id)
    return own.length > 0 && own.every((index) => shown.links[index]?.relation.from === id)
  }
  const callers = systems.filter(({ id }) => onlyCalls(id))
  const called = systems.filter(({ id }) => !onlyCalls(id))
  const right = new Set(called.slice(0, Math.ceil(systems.length / 2)).map(({ id }) => id))
  const sideOf = ({ id, kind }: C4Element): Side => (kind === 'person' ? 'top' : right.has(id) ? 'right' : 'left')
  return [...others.filter(({ kind }) => kind === 'person'), ...callers, ...called].map((element) => {
    const side = sideOf(element)
    const links = linksOf(element.id)
    const width = side === 'top' ? Math.max(BOX, links.length * LINK_COLUMN) : BOX
    const texts = textsOf(element, width)
    const height = Math.max(textHeight(texts), side === 'top' ? 0 : links.length * LINK_ROW)
    return { element, side, links, texts, width, height }
  })
}

const sum = (values: readonly number[], gap: number) =>
  values.reduce((total, value) => total + value, 0) + gap * Math.max(0, values.length - 1)

/** Die Beschriftung über und unter einer waagerechten oder neben einer senkrechten Linie. */
function labelled(index: number, relation: C4Relation, points: C4Point[], at: C4Point, upright: boolean): ContextEdge {
  const [x, y] = at
  return {
    index,
    from: relation.from,
    to: relation.to,
    points,
    upright,
    action: wrapText(relation.label, LABEL.width, TEXT.edge, 2),
    protocol: wrapText(relation.protocol, LABEL.width - 10, TEXT.edge, 1),
    label: { x: upright ? x + 8 : x - LABEL.width / 2, y: y - LABEL.height / 2, ...LABEL }
  }
}

/** Die Verbindungen zwischen dem System und einem Nachbarn, gerade und mit gleichem Abstand. */
function straightEdges(shown: C4ResolvedView, near: Neighbour, box: ContextBox, focus: ContextBox): ContextEdge[] {
  return near.links.flatMap((index, slot) => {
    const relation = shown.links[index]?.relation
    if (!relation) return []
    const part = (slot + 0.5) / near.links.length
    const outward = relation.from === focus.id
    if (near.side === 'top') {
      const x = Math.round(box.x + box.width * part)
      const ends: C4Point[] = [
        [x, box.y + box.height],
        [x, focus.y]
      ]
      const middle = (box.y + box.height + focus.y) / 2
      return [labelled(index, relation, outward ? ends.reverse() : ends, [x, middle], true)]
    }
    const y = Math.round(box.y + box.height * part)
    const [a, b] = near.side === 'left' ? [box.x + box.width, focus.x] : [box.x, focus.x + focus.width]
    const ends: C4Point[] = [
      [a, y],
      [b, y]
    ]
    return [labelled(index, relation, outward ? ends.reverse() : ends, [(a + b) / 2, y], false)]
  })
}

/** Die nächste freie Bahn je Seite außerhalb aller Kästen; jede Verbindung rückt sie nach außen. */
interface Ring {
  left: number
  right: number
  top: number
  bottom: number
}

/** Nimmt die nächste senkrechte Bahn der Seite. */
function takeColumn(ring: Ring, side: 'left' | 'right', step: number): number {
  const x = ring[side]
  ring[side] += side === 'left' ? -step : step
  return x
}

/** Nimmt die nächste waagerechte Bahn über oder unter den Kästen. */
function takeRow(ring: Ring, side: 'top' | 'bottom'): number {
  const y = ring[side]
  ring[side] += side === 'top' ? -LANE.above : LANE.above
  return y
}

/** Eine Verbindung zweier Nachbarn außen um alle Kästen herum. */
function outerEdge(
  index: number,
  relation: C4Relation,
  ends: readonly [{ box: ContextBox; side: Side; port: number }, { box: ContextBox; side: Side; port: number }],
  ring: Ring
): ContextEdge {
  const portOf = ({ box, side, port }: (typeof ends)[number]): C4Point => {
    const shift = port * 16
    if (side === 'top') return [box.x + box.width / 2 + shift, box.y]
    return [side === 'left' ? box.x : box.x + box.width, box.y + box.height / 2 + shift]
  }
  const [a, b] = ends
  const [start, end] = [portOf(a), portOf(b)]
  if (a.side === b.side && a.side !== 'top') {
    const x = takeColumn(ring, a.side, LANE.beside)
    const points: C4Point[] = [start, [x, start[1]], [x, end[1]], end]
    const edge = labelled(index, relation, points, [x, (start[1] + end[1]) / 2], true)
    return a.side === 'left' ? { ...edge, label: { ...edge.label, x: x - LABEL.width - 8 } } : edge
  }
  const overTop = a.side === 'top' || b.side === 'top'
  const y = takeRow(ring, overTop ? 'top' : 'bottom')
  const corner = ({ side }: (typeof ends)[number], port: C4Point): C4Point[] => {
    if (side === 'top') return [[port[0], y]]
    const x = takeColumn(ring, side, LANE.bare)
    return [
      [x, port[1]],
      [x, y]
    ]
  }
  const first = corner(a, start)
  const last = corner(b, end).reverse()
  const middle: C4Point = [(first.at(-1)![0] + last[0]![0]) / 2, y]
  return labelled(index, relation, [start, ...first, ...last, end], middle, false)
}

/** Verschiebt alles so, dass die Zeichnung bei `MARGIN` beginnt, und misst sie. */
function framed(boxes: ContextBox[], edges: ContextEdge[]): ContextLayout {
  const rects = [...boxes, ...edges.map(({ label }) => label)]
  const points = edges.flatMap((edge) => edge.points)
  const left = Math.min(...rects.map(({ x }) => x), ...points.map(([x]) => x)) - MARGIN
  const top = Math.min(...rects.map(({ y }) => y), ...points.map(([, y]) => y)) - MARGIN
  const right = Math.max(...rects.map(({ x, width }) => x + width), ...points.map(([x]) => x)) + MARGIN
  const bottom = Math.max(...rects.map(({ y, height }) => y + height), ...points.map(([, y]) => y)) + MARGIN
  const moved = <T extends { x: number; y: number }>(rect: T): T => ({ ...rect, x: rect.x - left, y: rect.y - top })
  return {
    width: Math.ceil(right - left),
    height: Math.ceil(bottom - top),
    groups: [],
    boxes: boxes.map(moved),
    edges: edges.map((edge) => ({
      ...edge,
      label: moved(edge.label),
      points: edge.points.map(([x, y]): C4Point => [x - left, y - top])
    }))
  }
}

/** Das Layout des Systemkontexts; `undefined` für jede andere Sicht. */
export function layoutContext(shown: C4ResolvedView): ContextLayout | undefined {
  const { scope } = shown
  if (shown.view.kind !== 'context' || !scope) return undefined
  const neighbours = neighboursOf(shown, scope.id)
  const at = (side: Side) => neighbours.filter((near) => near.side === side)
  const persons = at('top')
  const topWidth = sum(
    persons.map(({ width }) => width),
    TOP_BOX_GAP
  )
  const columnOf = (side: Side) =>
    sum(
      at(side).map(({ height }) => height),
      ROW_GAP
    )
  const width = Math.max(FOCUS, topWidth)
  const texts = textsOf(scope, Math.min(width, 2 * FOCUS))
  const height = Math.max(textHeight(texts) + 24, columnOf('left'), columnOf('right'))
  const focus: ContextBox = { id: scope.id, x: 0, y: 0, width, height, focus: true, ...texts }

  const boxes: ContextBox[] = [focus]
  let x = (width - topWidth) / 2
  for (const near of persons) {
    boxes.push(boxOf(near, x, -TOP_GAP - near.height))
    x += near.width + TOP_BOX_GAP
  }
  for (const side of ['left', 'right'] as const) {
    let y = (height - columnOf(side)) / 2
    for (const near of at(side)) {
      boxes.push(boxOf(near, side === 'left' ? -GUTTER - BOX : width + GUTTER, y))
      y += near.height + ROW_GAP
    }
  }

  const byId = new Map(boxes.map((box) => [box.id, box]))
  const nearById = new Map(neighbours.map((near) => [near.element.id, near]))
  const edges = neighbours.flatMap((near) => straightEdges(shown, near, byId.get(near.element.id)!, focus))
  const ring: Ring = {
    left: Math.min(...boxes.map((box) => box.x)) - LANE.first,
    right: Math.max(...boxes.map((box) => box.x + box.width)) + LANE.first,
    top: Math.min(...boxes.map((box) => box.y)) - LANE.first - LABEL.height / 2,
    bottom: Math.max(...boxes.map((box) => box.y + box.height)) + LANE.first + LABEL.height / 2
  }
  const ports = new Map<string, number>()
  const portOf = (id: string) => {
    const used = ports.get(id) ?? 0
    ports.set(id, used + 1)
    // Abwechselnd unter und über der Mitte: 0, 1, -1, 2, -2 …
    return used % 2 ? (used + 1) / 2 : -used / 2
  }
  for (const [index, { relation }] of shown.links.entries()) {
    const [a, b] = [nearById.get(relation.from), nearById.get(relation.to)]
    if (!a || !b || a === b) continue
    const endOf = (near: Neighbour) => ({
      box: byId.get(near.element.id)!,
      side: near.side,
      port: portOf(near.element.id)
    })
    edges.push(outerEdge(index, relation, [endOf(a), endOf(b)], ring))
  }
  return framed(boxes, edges)
}

const boxOf = (near: Neighbour, x: number, y: number): ContextBox => ({
  id: near.element.id,
  x,
  y,
  width: near.width,
  height: near.height,
  focus: false,
  ...near.texts
})
