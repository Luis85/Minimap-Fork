import { it, expect } from 'vitest'
import { parseCanvas } from '@src/shared/canvas/parse'
import { kinds, umlExample } from '@src/shared/diagrams/uml/catalog'
import { readUml } from '@src/shared/diagrams/uml/model'
import { umlBoard } from '@src/shared/diagrams/uml/board'

function draw(input: unknown) {
  const read = readUml(input)
  if ('problem' in read) throw new Error(JSON.stringify(read.problem))
  const raw = umlBoard(read.model)
  expect(umlBoard(read.model)).toBe(raw)
  const parsed = parseCanvas(raw)
  if (!parsed.ok) throw new Error(parsed.reason)
  return parsed.file.doc
}
it.each(kinds)('zeichnet %s mit eindeutigen IDs, verbundenen Enden und ohne überlappende Karten', (kind) => {
  const { nodes, edges } = draw(umlExample(kind))
  const ids = new Set([...nodes, ...edges].map((n) => n.id))
  expect(ids.size).toBe(nodes.length + edges.length)
  expect(nodes[0]?.type).toBe('group')
  for (const e of edges) {
    expect(nodes.some((n) => n.id === e.fromNode)).toBe(true)
    expect(nodes.some((n) => n.id === e.toNode)).toBe(true)
  }
  for (const [i, n] of nodes.slice(1).entries()) {
    for (const other of nodes.slice(i + 2)) {
      expect(
        n.x + n.width <= other.x ||
          n.y + n.height <= other.y ||
          other.x + other.width <= n.x ||
          other.y + other.height <= n.y
      ).toBe(true)
    }
  }
})
it('setzt die Raute ans Ganze, die offene Spitze an den Obertyp und trennt Operationen von Attributen', () => {
  const model = umlExample('class')
  const { nodes, edges } = draw(model)
  expect(nodes[1]?.text).toBe('Project\n---\n- name: String\n---\n+ plan()')
  expect(edges[0]).toMatchObject({ fromEnd: 'arrow', toEnd: 'none', styleAttributes: { arrow: 'diamond' } })
  expect(draw({ ...model, edges: [{ from: 'n1', to: 'n0', relation: 'generalization' }] }).edges[0]).toMatchObject({
    fromSide: 'left',
    styleAttributes: { arrow: 'triangle-outline' }
  })
})
it('behält Nachricht und Rückgabe auf getrennten Zeilen und nummeriert die Kommunikation', () => {
  const { edges } = draw(umlExample('sequence'))
  expect(edges.find((e) => e.label === 'Contents')).toMatchObject({
    fromSide: 'left',
    styleAttributes: { path: 'short-dashed' }
  })
  expect(draw(umlExample('communication')).edges[0]?.label).toBe('1. Open')
})
it('berücksichtigt feste Plätze, auch wenn sie erst später in der Datei stehen', () => {
  const model = umlExample('class')
  const { nodes } = draw({ ...model, nodes: model.nodes.map((n, i) => (i ? { ...n, at: [0, 0] } : n)) })
  expect(nodes[1]!.y).toBeGreaterThan(nodes[2]!.y)
})
const diagram = umlExample('class')
const first = diagram.nodes[0]!
it.each([
  [{ kind: 'missing' }, 'allowed_value'],
  [{ nodes: [first, first] }, 'duplicate'],
  [{ nodes: [{ ...first, label: '' }] }, 'label_missing'],
  [{ nodes: [{ ...first, role: 'actor' }] }, 'unexpected_role'],
  [{ nodes: diagram.nodes.map((n) => ({ ...n, at: [0, 0] })) }, 'occupied_cell'],
  [{ edges: [{ from: 'n0', to: 'n0', relation: 'association' }] }, 'self_link_unsupported'],
  [{ edges: [{ from: 'n0', to: 'n1', relation: 'call' }] }, 'unexpected_relation'],
  [{ ...umlExample('sequence'), edges: [{ from: 'n0', to: 'n1', relation: 'reply' }] }, 'message_missing'],
  [{ ...umlExample('timing'), ticks: ['a', 'b'] }, 'one_state_per_tick'],
  [{ ticks: ['a', 'b'] }, 'timing_only']
] as const)('lehnt ungültige Modelle ab (%s)', (change, rule) => {
  expect(readUml({ ...diagram, ...change })).toMatchObject({ problem: { rule } })
})
