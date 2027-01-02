import { withBoardEntry } from '@src/shared/canvas/minimap-extension'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { readDesign } from '@src/shared/diagrams/architecture/model'
import { architectureBoard } from '@src/shared/diagrams/architecture/board'
import { inspectArchitecture, iterate } from '@src/shared/diagrams/architecture/review'

function fixture() {
  const parsed = readDesign(JSON.parse(readFileSync('docs/diagramme/whiteboard.architecture.json', 'utf8')))
  if ('problem' in parsed) throw new Error(parsed.problem.rule)
  return parsed.model
}
function snapshot(doc: unknown) {
  const read = inspectArchitecture(JSON.stringify(doc))
  if ('problem' in read) throw new Error(read.problem.rule)
  return read
}
it('hält die Frage bei ihrer Sicht und die Antwort über die nächste Runde hinaus fest', () => {
  const model = fixture()
  const item = model.questions[0]!
  item.decision = { by: 'Review', choice: item.recommendation, reason: 'Vergleich' }
  const review = snapshot(architectureBoard(model, 2))
  expect(review.edits).toEqual([])
  expect(iterate(fixture(), review)).toMatchObject({ problem: { rule: 'missing_decision', id: 'D1' } })
  expect(iterate({ ...model, id: 'other' }, review)).toMatchObject({ problem: { rule: 'different_design' } })
})
it('bewahrt eine verschobene Karte und eine Freihandnotiz bei neuer Beschreibung', () => {
  const model = fixture()
  const doc = architectureBoard(model, 1)
  const card = doc.nodes.find((n) => n.id === 'context:agent')!
  card.x += 47
  const ink = { id: 'mark', points: [1, 2, 3, 4] }
  const saved = snapshot(withBoardEntry(doc, 'strokes', [ink]))
  model.c4.elements[1]!.description = 'Zeichnet'
  const next = iterate(model, saved)
  if ('problem' in next) throw new Error(next.problem.rule)
  expect(next.doc.nodes.find((n) => n.id === card.id)).toMatchObject({
    x: card.x,
    text: expect.stringContaining('Zeichnet')
  })
  expect(next.doc.metadata).toMatchObject({ minimap: { strokes: [ink] } })
  expect(snapshot(next.doc).edits).toEqual([expect.objectContaining({ id: card.id, fields: ['x'] })])
})
it('verhindert Löschen gegen Ändern und akzeptiert keine doppelten IDs', () => {
  const model = fixture()
  const doc = architectureBoard(model, 1)
  doc.nodes.find((n) => n.id === ':review:D1')!.text = 'Offen'
  expect(iterate({ ...model, questions: [] }, snapshot(doc))).toMatchObject({
    problem: { rule: 'review_conflict', ids: [':review:D1'] }
  })
  doc.nodes.push(doc.nodes[0]!)
  expect(inspectArchitecture(JSON.stringify(doc))).toMatchObject({ problem: { rule: 'duplicate_id' } })
})
it('erklärt fachliche Fehler mit dem Pfad im gemeinsamen Modell', () => {
  const model = fixture(),
    q = model.questions[0]!
  expect(readDesign({ ...model, questions: [q, q] })).toMatchObject({ problem: { path: '/questions/1/id' } })
  expect(readDesign({ ...model, questions: [{ ...q, recommendation: 'A' }] })).toMatchObject({
    problem: { rule: 'unknown_option' }
  })
  expect(readDesign({ ...model, questions: [{ ...q, alternatives: ['A', 'A'] }] })).toMatchObject({
    problem: { rule: 'duplicate_option' }
  })
  expect(readDesign({ ...model, uml: [{ ...model.uml[0], id: q.view }] })).toMatchObject({
    problem: { path: '/uml/0/id' }
  })
  model.uml[0]!.model.edges[0]!.to = 'missing'
  expect(readDesign(model)).toMatchObject({ problem: { path: '/uml/0/model/edges/0' } })
  model.c4.views[0]!.scope = 'missing'
  expect(readDesign(model)).toMatchObject({ problem: { path: '/c4/views/0/scope' } })
})
