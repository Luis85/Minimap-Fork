import type { CanvasNode, CanvasEdge } from '../../canvas/model'
import type { UmlModel } from './model'
import { linkEdge } from './links'

function box(id: string, text: string, x: number, y: number, width = 240, height = 68): CanvasNode {
  return {
    id,
    type: 'text',
    text,
    x: x - width / 2,
    y: y - height / 2,
    width,
    height,
    styleAttributes: { textAlign: 'center' },
    minimap: { kind: 'uml-lifeline' }
  }
}
function line(a: CanvasNode, b: CanvasNode, vertical: boolean): CanvasEdge {
  return {
    id: ':line:' + b.id,
    fromNode: a.id,
    toNode: b.id,
    fromSide: vertical ? 'bottom' : 'right',
    toSide: vertical ? 'top' : 'left',
    toEnd: 'none',
    styleAttributes: { path: vertical ? 'short-dashed' : 'solid', pathfindingMethod: 'square' }
  }
}

function timing(model: UmlModel, ticks: string[]) {
  const nodes = ticks.map((text, i) => box(':tick:' + i, text, 340 + i * 300, 0))
  const edges: CanvasEdge[] = []
  let offset = 130
  for (const n of model.nodes) {
    const levels = [...new Set(n.details)]
    nodes.push(box(n.id, n.label, 0, offset))
    let previous: CanvasNode | undefined
    for (const [i, value] of n.details.entries()) {
      const state = box(n.id + ':' + i, value, 340 + i * 300, offset + levels.indexOf(value) * 95, 180)
      state['minimap'] = { kind: 'uml-signal' }
      nodes.push(state)
      if (previous) edges.push(line(previous, state, false))
      previous = state
    }
    offset += levels.length * 95 + 60
  }
  return { nodes, edges }
}

/** Jede Nachricht hat zwei eigene Anker. Antwort und Aufruf liegen nie übereinander. */
export function timelines(model: UmlModel) {
  if (model.ticks) return timing(model, model.ticks)
  const nodes = model.nodes.map((n, i) => box(n.id, n.label, i * 420, 0))
  const edges: CanvasEdge[] = []
  const last = new Map(nodes.map((n) => [n.id, n]))
  function anchor(id: string, i: number) {
    const before = last.get(id)!
    const point = box(id + ':' + i, '', before.x + before.width / 2, 125 + i * 104, 16, 42)
    point['minimap'] = { kind: 'uml-activation' }
    edges.push(line(before, point, true))
    nodes.push(point)
    last.set(id, point)
    return point
  }
  for (const [i, e] of model.edges.entries()) edges.push(linkEdge(anchor(e.from, i), anchor(e.to, i), e, i))
  for (const n of model.nodes) anchor(n.id, model.edges.length)
  return { nodes, edges }
}
