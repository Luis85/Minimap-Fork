import { ADVANCED_VERSION, type CanvasDoc, type CanvasNode } from '../../canvas/model'
import { resolveC4View } from '../../interactions/c4/resolve'
import { umlDocument } from '../uml/board'
import { DIAGRAM_WORDS } from '../words'
import type { Design } from './model'

const captions = {
  de: { open: 'Offen', decided: 'Entschieden', suggest: 'Vorschlag', cost: 'Abwägung', round: 'Stand' },
  en: { open: 'Open', decided: 'Decided', suggest: 'Proposal', cost: 'Trade-off', round: 'Revision' }
}
const colors: Record<string, string> = { person: '3', system: '5', container: '4', component: '4', code: '6' }

/** Dieselben Textkarten, Verbindungen und Rastermaße wie in den UML-Sichten. */
function structure(design: Design, id: string) {
  const { c4, language } = design
  const { view, elements, links } = resolveC4View(c4, id)!
  const words = DIAGRAM_WORDS[language].picture
  const doc = umlDocument({
    kind: 'component',
    title: 'C4  ·  ' + words.viewKind[view.kind] + '  /  ' + view.title,
    nodes: elements.map(({ element: e }) => ({
      id: e.id,
      role: 'note',
      label: e.label,
      details: [
        [words.elementKind[e.kind], e.technology].filter(Boolean).join(' · '),
        e.description,
        e.source?.split('/').at(-1) ?? words.assumption
      ]
    })),
    edges: links.map(({ relation: r }) => ({
      from: r.from,
      to: r.to,
      relation: r.source ? 'flow' : 'dependency',
      label: r.label
    }))
  })
  for (const [i, { element }] of elements.entries()) doc.nodes[i + 1]!.color = colors[element.kind] ?? '5'
  for (const [i, { relation }] of links.entries()) {
    const edge = doc.edges[i]!
    edge.id = 'link:' + relation.id
    edge['minimap'] = { kind: 'c4', protocol: relation.protocol, source: relation.source ?? null }
  }
  return doc
}
function reviewCard(design: Design, q: Design['questions'][number], y: number): CanvasNode {
  const w = captions[design.language]
  const d = q.decision
  const title = [q.id, d ? w.decided : w.open, q.question].join('  ·  ')
  const lines = [q.alternatives.join('   /   '), w.suggest + ' · ' + q.recommendation, w.cost + ' · ' + q.tradeoff]
  if (d) lines.push(d.by + ' · ' + d.choice + ' — ' + d.reason)
  const text = [title, '---', ...lines].join('\n')
  const rows = text.split('\n').reduce((n, s) => n + Math.max(1, Math.ceil(s.length / 69)), 0)
  return {
    id: ':review:' + q.id,
    type: 'text',
    x: 0,
    y,
    width: 860,
    height: rows * 26 + 38,
    color: d ? '4' : '3',
    text,
    minimap: { kind: 'uml-note' }
  }
}

/** IDs sind pro Sicht stabil, auch wenn ein Element in mehreren Sichten vorkommt. */
export function architectureBoard(design: Design, round: number): CanvasDoc {
  const stamp = [design.c4.title, captions[design.language].round + ' ' + round, design.c4.revision].join('  ·  ')
  const frame: CanvasNode = { id: 'architecture', type: 'group', label: stamp, x: -64, y: -96, width: 1000, height: 0 }
  const board: CanvasDoc = {
    nodes: [frame],
    edges: [],
    metadata: { version: ADVANCED_VERSION, minimap: { version: 1, architecture: { round, design } } }
  }
  let top = 0
  function append(id: string, doc: CanvasDoc) {
    const first = doc.nodes[0]!
    const dx = -first.x
    const dy = top - first.y
    const prefix = id + ':'
    for (const node of doc.nodes) board.nodes.push({ ...node, id: prefix + node.id, x: node.x + dx, y: node.y + dy })
    for (const e of doc.edges)
      board.edges.push({ ...e, id: prefix + e.id, fromNode: prefix + e.fromNode, toNode: prefix + e.toNode })
    frame.width = Math.max(frame.width, first.width + 128)
    top += first.height + 24
    for (const q of design.questions.filter((item) => item.view === id)) {
      const card = reviewCard(design, q, top)
      board.nodes.push(card)
      top += card.height + 24
    }
    top += 48
  }
  for (const v of design.c4.views) append(v.id, structure(design, v.id))
  for (const { id, model } of design.uml) append(id, umlDocument({ ...model, title: 'UML  ·  ' + model.title }))
  frame.height = top + 96
  return board
}
