import { linkEdge } from './links'
import { ADVANCED_VERSION, DEFAULT_LAYOUT, type CanvasDoc, type CanvasNode } from '../../canvas/model'
import { serializeCanvas } from '../../canvas/serialize'
import type { Participant, UmlModel } from './model'
import { timelines } from './timelines'

type Role = Participant['role']

const shapes: Partial<Record<Role, string>> = {
  useCase: 'circle',
  decision: 'diamond',
  initial: 'circle',
  final: 'circle',
  action: 'pill',
  state: 'rectangle',
  artifact: 'document'
}
const stereotypes: Partial<Record<Role, string>> = {
  interface: 'interface',
  component: 'component',
  device: 'device',
  environment: 'executionEnvironment',
  artifact: 'artifact',
  profile: 'profile',
  stereotype: 'stereotype',
  metaclass: 'metaclass',
  interaction: 'ref',
  port: 'port'
}
function caption(n: Participant) {
  const heading = stereotypes[n.role]
  const lines = [...(heading ? ['«' + heading + '»'] : []), n.label]
  if (n.details.length) {
    lines.push('---')
    const operations = n.role === 'class' ? n.details.findIndex((member) => member.includes('(')) : -1
    for (const [i, detail] of n.details.entries()) {
      if (i > 0 && i === operations) lines.push('---')
      lines.push(detail)
    }
  }
  return lines.join('\n')
}

function card(n: Participant): CanvasNode {
  const small = ['initial', 'final', 'join', 'fork'].includes(n.role)
  const text = caption(n)
  const longest = Math.max(...text.split('\n').map((s) => s.length))
  const width = small ? 60 : Math.max(240, Math.min(520, longest * 11 + 60))
  const lines = text.split('\n').reduce((count, s) => count + Math.max(1, Math.ceil((s.length * 11) / (width - 40))), 0)
  const extra: Partial<Record<Role, number>> = {
    actor: 90,
    decision: Math.ceil(width * 0.46),
    useCase: Math.ceil(width * 0.28)
  }
  const height = small ? 60 : Math.max(100, lines * 26 + 38 + (extra[n.role] ?? 0))
  return {
    id: n.id,
    type: 'text',
    x: -width / 2,
    y: -height / 2,
    width,
    height,
    text,
    minimap: { kind: 'uml-' + n.role },
    styleAttributes: { shape: shapes[n.role] ?? 'rectangle', textAlign: n.details.length ? 'left' : 'center' }
  }
}

/** Gleiche Zielebene bei Verzweigungen. Rückkanten verändern bereits vergebene Plätze nicht. */
function grid(model: UmlModel) {
  const cards = model.nodes.map((n) => card(n))
  const width = Math.max(...cards.map((n) => n.width)) + 190
  const height = Math.max(...cards.map((n) => n.height)) + 115
  const taken = new Set(model.nodes.flatMap((n) => (n.at ? [String(n.at)] : [])))
  const columns = new Map<string, number>()
  for (const [i, n] of model.nodes.entries()) {
    const parents = model.edges.filter((e) => e.to === n.id && columns.has(e.from))
    const level = parents.length ? Math.max(...parents.map((e) => columns.get(e.from)!)) + 1 : i
    const [col, row] = n.at ?? [level, 0]
    let free = row
    if (!n.at) while (taken.has(String([col, free]))) free++
    taken.add(String([col, free]))
    columns.set(n.id, col)
    cards[i]!.x += col * width
    cards[i]!.y += free * height
  }
  const byId = new Map(cards.map((n) => [n.id, n]))
  const edges = model.edges.map((e, i) =>
    linkEdge(byId.get(e.from)!, byId.get(e.to)!, e, i, model.kind === 'communication')
  )
  return { nodes: cards, edges }
}

export function umlDocument(model: UmlModel) {
  const { nodes, edges } = model.kind === 'sequence' || model.kind === 'timing' ? timelines(model) : grid(model)
  const x = Math.min(...nodes.map((n) => n.x)) - 60
  const y = Math.min(...nodes.map((n) => n.y)) - 60
  const width = Math.max(...nodes.map((n) => n.x + n.width)) - x + 60
  const height = Math.max(...nodes.map((n) => n.y + n.height)) - y + 60
  const frame: CanvasNode = { id: 'uml:frame', type: 'group', label: model.title, x, y, width, height }
  const doc: CanvasDoc = {
    metadata: { version: ADVANCED_VERSION, minimap: { version: 1, uml: model.kind } },
    nodes: [frame, ...nodes],
    edges
  }
  return doc
}

export function umlBoard(model: UmlModel) {
  return serializeCanvas({ doc: umlDocument(model), layout: DEFAULT_LAYOUT })
}
