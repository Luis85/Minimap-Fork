/**
 * Das Layout einer C4-Sicht (agent-driven-interactions/50): feste, deterministische Geometrie ohne Messung im DOM.
 * Elemente stehen in Spalten nach ihrem Rang entlang der Verbindungen (längster Weg, Rückkanten zählen nicht) und
 * innerhalb des Kastens ihrer Grenze; Deployment-Knoten verschachteln sich, sonst gilt nur die direkte Grenze.
 * Jeder Kasten hat dieselbe Größe, lange Namen kürzt die Oberfläche und nennt sie ganz in Auswahl und Text.
 *
 * Verbindungen zwischen denselben zwei Elementen bekommen nebeneinanderliegende Linien, auch gegenläufige. Jede
 * Beschriftung sucht entlang ihrer Linie eine freie Stelle, die weder einen Kasten, einen Gruppenkopf noch eine
 * andere Beschriftung deckt; findet sie keine, steht sie in einer Reihe unter der Zeichnung.
 */
import type { C4Element, C4Model } from '../../../shared/interactions/c4/model'
import type { C4ResolvedView } from '../../../shared/interactions/c4/resolve'

export interface C4Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface C4Box extends C4Rect {
  id: string
}

/** Der Kasten einer Grenze mit seinem Kopf, in dem Name und Art stehen. */
export interface C4Group extends C4Rect {
  id: string
  depth: number
  head: C4Rect
}

/** Eine Verbindung an der Stelle `index` der Sicht: Linie mit Pfeil am Ziel und die Fläche ihrer Beschriftung. */
export interface C4Edge {
  index: number
  from: string
  to: string
  points: [number, number][]
  label: C4Rect
}

export interface C4Layout {
  width: number
  height: number
  boxes: C4Box[]
  groups: C4Group[]
  edges: C4Edge[]
}

export const C4_BOX = { width: 200, height: 128 }
export const C4_LABEL = { width: 152, height: 40 }
const GAP_X = 176
const GAP_Y = 56
const PAD = 20
const HEAD = 28
const MARGIN = 24
const SPREAD = 24

interface Node {
  id: string
  group?: C4Element
  children: Node[]
  rank: number
  width: number
  height: number
  x: number
  y: number
}

/** Der Rang je Mitglied: längster Weg über Verbindungen, die keine Rückkante der Tiefensuche sind. */
function ranksOf(members: readonly string[], links: readonly { from: string; to: string }[]): Map<string, number> {
  const inView = new Set(members)
  const outgoing = new Map<string, string[]>()
  for (const { from, to } of links)
    if (inView.has(from) && inView.has(to) && from !== to) outgoing.set(from, [...(outgoing.get(from) ?? []), to])
  const state = new Map<string, 'open' | 'done'>()
  const forward: [string, string][] = []
  const visit = (id: string): void => {
    state.set(id, 'open')
    for (const to of outgoing.get(id) ?? []) {
      if (state.get(to) === 'open') continue
      forward.push([id, to])
      if (!state.has(to)) visit(to)
    }
    state.set(id, 'done')
  }
  for (const id of members) if (!state.has(id)) visit(id)
  const rank = new Map(members.map((id) => [id, 0]))
  for (let round = 0; round < members.length; round++)
    for (const [from, to] of forward) rank.set(to, Math.max(rank.get(to) ?? 0, (rank.get(from) ?? 0) + 1))
  return rank
}

/** Die Grenzen eines Mitglieds, die äußerste zuerst; ohne die, die selbst in der Sicht stehen. */
function chainOf(element: C4Element, elements: Map<string, C4Element>, members: Set<string>, nested: boolean) {
  const chain: C4Element[] = []
  let parent = element.parent === undefined ? undefined : elements.get(element.parent)
  while (parent && !members.has(parent.id) && chain.length < elements.size) {
    chain.unshift(parent)
    if (!nested) break
    parent = parent.parent === undefined ? undefined : elements.get(parent.parent)
  }
  return chain
}

const node = (id: string, rank: number, group?: C4Element): Node => ({
  id,
  ...(group && { group }),
  children: [],
  rank,
  width: 0,
  height: 0,
  x: 0,
  y: 0
})

function treeOf(model: C4Model, shown: C4ResolvedView): Node {
  const elements = new Map(model.elements.map((element) => [element.id, element]))
  const members = shown.elements.map((item) => item.element)
  const ids = new Set(members.map((element) => element.id))
  const ranks = ranksOf(
    members.map((element) => element.id),
    shown.links.map(({ relation }) => relation)
  )
  const root = node('', 0)
  for (const element of members) {
    let holder = root
    for (const boundary of chainOf(element, elements, ids, shown.view.kind === 'deployment')) {
      let group = holder.children.find((child) => child.group?.id === boundary.id)
      if (!group) holder.children.push((group = node(boundary.id, Infinity, boundary)))
      holder = group
    }
    holder.children.push(node(element.id, ranks.get(element.id) ?? 0))
  }
  return root
}

/** Die Kinder in Spalten nach Rang, jede Spalte von oben nach unten. */
function bandsOf(parent: Node): Node[][] {
  const ranks = [...new Set(parent.children.map((child) => child.rank))].sort((a, b) => a - b)
  return ranks.map((rank) => parent.children.filter((child) => child.rank === rank))
}

/** Größe und Rang von unten nach oben. */
function measure(item: Node): void {
  if (!item.group && item.id) {
    item.width = C4_BOX.width
    item.height = C4_BOX.height
    return
  }
  for (const child of item.children) measure(child)
  if (item.group) item.rank = Math.min(...item.children.map((child) => child.rank))
  const bands = bandsOf(item)
  const width = bands.reduce((sum, band) => sum + Math.max(...band.map((child) => child.width)), 0)
  const heights = bands.map((band) => band.reduce((sum, child) => sum + child.height, 0) + GAP_Y * (band.length - 1))
  const inner = { width: width + GAP_X * (bands.length - 1), height: Math.max(0, ...heights) }
  item.width = inner.width + (item.group ? 2 * PAD : 0)
  item.height = inner.height + (item.group ? HEAD + 2 * PAD : 0)
}

/** Lage von oben nach unten; Kästen und Gruppen werden eingesammelt. */
function place(item: Node, x: number, y: number, depth: number, into: { boxes: C4Box[]; groups: C4Group[] }): void {
  item.x = x
  item.y = y
  const { width, height } = item
  if (!item.group && item.id) {
    into.boxes.push({ id: item.id, x, y, width, height })
    return
  }
  if (item.group) into.groups.push({ id: item.id, depth, x, y, width, height, head: { x, y, width, height: HEAD } })
  let left = x + (item.group ? PAD : 0)
  const top = y + (item.group ? HEAD + PAD : 0)
  for (const band of bandsOf(item)) {
    let down = top
    for (const child of band) {
      place(child, left, down, depth + (item.group ? 1 : 0), into)
      down += child.height + GAP_Y
    }
    left += Math.max(...band.map((child) => child.width)) + GAP_X
  }
}

const overlaps = (a: C4Rect, b: C4Rect): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

/** Wo die Linie von `inside` nach `toward` den Rand von `rect` verlässt. */
function exit(rect: C4Rect, inside: [number, number], toward: [number, number]): [number, number] {
  const [x, y] = inside
  const dx = toward[0] - x
  const dy = toward[1] - y
  const limits = [
    dx > 0 ? (rect.x + rect.width - x) / dx : dx < 0 ? (rect.x - x) / dx : Infinity,
    dy > 0 ? (rect.y + rect.height - y) / dy : dy < 0 ? (rect.y - y) / dy : Infinity
  ]
  const t = Math.min(1, ...limits)
  return [Math.round(x + dx * t), Math.round(y + dy * t)]
}

const center = (rect: C4Rect): [number, number] => [rect.x + rect.width / 2, rect.y + rect.height / 2]

/** Die Linie einer Verbindung: versetzt nach ihrer Stelle unter den Verbindungen desselben Paars. */
function lineOf(from: C4Box, to: C4Box, slot: number, count: number): [number, number][] {
  if (from.id === to.id) {
    const { x, y, width, height } = from
    const right = x + width
    return [
      [right, y + height * 0.3 + slot * 8],
      [right + 32, y + height * 0.3 + slot * 8],
      [right + 32, y + height * 0.7 + slot * 8],
      [right, y + height * 0.7 + slot * 8]
    ]
  }
  // Die Normale zeigt für beide Richtungen eines Paars gleich, damit gegenläufige Linien nicht aufeinander liegen.
  const [first, second] = from.id < to.id ? [from, to] : [to, from]
  const [ax, ay] = center(first)
  const [bx, by] = center(second)
  const length = Math.hypot(bx - ax, by - ay) || 1
  const normal: [number, number] = [-(by - ay) / length, (bx - ax) / length]
  const step = count > 1 ? Math.min(SPREAD, (Math.min(C4_BOX.width, C4_BOX.height) - 16) / (count - 1)) : 0
  const offset = (slot - (count - 1) / 2) * step
  const shift = ([x, y]: [number, number]): [number, number] => [x + normal[0] * offset, y + normal[1] * offset]
  const start = shift(center(from))
  const end = shift(center(to))
  return [exit(from, start, end), exit(to, end, start)]
}

const ALONG = [0.5, 0.38, 0.62, 0.26, 0.74, 0.14, 0.86]
/** Seitliche Stufen in Höhe einer Beschriftung; zuerst zur Seite, auf die die Linie versetzt ist. */
const ACROSS = [0, 1, -1, 2, -2, 3, -3]

/** Eine freie Stelle für die Beschriftung entlang der Linie; `undefined`, wenn keine frei ist. */
function labelOn(points: [number, number][], side: number, blocked: readonly C4Rect[], bounds: C4Rect) {
  const [[ax, ay], [bx, by]] = [points[0]!, points.at(-1)!]
  const length = Math.hypot(bx - ax, by - ay) || 1
  const normal = [-(by - ay) / length, (bx - ax) / length]
  for (const t of ALONG)
    for (const across of ACROSS) {
      const shift = across * side * (C4_LABEL.height + 4)
      const x = Math.round(ax + (bx - ax) * t + normal[0]! * shift - C4_LABEL.width / 2)
      const y = Math.round(ay + (by - ay) * t + normal[1]! * shift - C4_LABEL.height / 2)
      const rect: C4Rect = { x, y, ...C4_LABEL }
      const within = x >= 0 && y >= 0 && x + rect.width <= bounds.width && y + rect.height <= bounds.height
      if (within && !blocked.some((other) => overlaps(rect, other))) return rect
    }
  return undefined
}

/** Das Layout der aufgelösten Sicht `shown`. */
export function layoutC4View(model: C4Model, shown: C4ResolvedView): C4Layout {
  const root = treeOf(model, shown)
  measure(root)
  const found = { boxes: [] as C4Box[], groups: [] as C4Group[] }
  place(root, MARGIN, MARGIN, 0, found)
  const order = new Map(shown.elements.map((item, index) => [item.element.id, index]))
  const boxes = found.boxes.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
  const byId = new Map(boxes.map((box) => [box.id, box]))
  const width = root.width + 2 * MARGIN
  let height = root.height + 2 * MARGIN
  const pairOf = ({ from, to }: { from: string; to: string }) => [from, to].sort().join('\u0000')
  const pairs = shown.links.map(({ relation }) => pairOf(relation))
  const blocked: C4Rect[] = [...boxes, ...found.groups.map((group) => group.head)]
  const spill: C4Rect[] = []
  const edges = shown.links.flatMap(({ relation }, index) => {
    const from = byId.get(relation.from)
    const to = byId.get(relation.to)
    if (!from || !to) return []
    const pair = pairs[index]
    const slot = pairs.slice(0, index).filter((other) => other === pair).length
    const count = pairs.filter((other) => other === pair).length
    const points = lineOf(from, to, slot, count)
    // Die Seite, auf die die Linie im Paar versetzt ist, in Richtung ihrer eigenen Normalen gerechnet.
    const side = (slot >= (count - 1) / 2 ? 1 : -1) * (from.id < to.id ? 1 : -1)
    // Beschriftungen eines Paars stehen auf einem Raster um die Mittellinie, nicht um die versetzte Linie.
    const base = from.id === to.id ? points : [center(from), center(to)]
    let label = labelOn(base, side, blocked, { x: 0, y: 0, width, height })
    if (!label) {
      // Eine Reihe unter der Zeichnung, von links nach rechts, bei Bedarf eine weitere.
      const perRow = Math.max(1, Math.floor((width - MARGIN) / (C4_LABEL.width + 8)))
      const row = Math.floor(spill.length / perRow)
      const column = spill.length % perRow
      label = { x: MARGIN + column * (C4_LABEL.width + 8), y: root.height + MARGIN + GAP_Y / 2 + row * 48, ...C4_LABEL }
      spill.push(label)
      height = Math.max(height, label.y + label.height + MARGIN)
    }
    blocked.push(label)
    return [{ index, from: from.id, to: to.id, points, label }]
  })
  return { width, height, boxes, groups: found.groups, edges }
}
