import { boardEntry } from '../../canvas/minimap-extension'
import { mergeCanvas, sameValue } from '../../canvas/merge'
import type { CanvasDoc } from '../../canvas/model'
import { parseCanvas } from '../../canvas/parse'
import { asObject } from '../../util/as-object'
import { architectureBoard } from './board'
import { readDesign, type Design } from './model'

type Part = CanvasDoc['nodes'][number] | CanvasDoc['edges'][number]
interface Change {
  id: string
  change: 'added' | 'removed' | 'edited'
  fields: string[]
  before: string | undefined
  after: string | undefined
}
const parts = (doc: CanvasDoc) => new Map([...doc.nodes, ...doc.edges].map((part) => [part.id, part]))
const content = (part: Part | undefined) => (typeof part?.['text'] === 'string' ? part['text'] : part?.label)
function changes(base: CanvasDoc, current: CanvasDoc) {
  const before = parts(base)
  const after = parts(current)
  const result: Change[] = []
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const a = before.get(id)
    const b = after.get(id)
    if (sameValue(a, b)) continue
    const fields = [...new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])].filter(
      (key) => !sameValue(a?.[key], b?.[key])
    )
    result.push({ id, change: !a ? 'added' : !b ? 'removed' : 'edited', fields, before: content(a), after: content(b) })
  }
  return result
}
export function summary(design: Design) {
  const { elements, relations, revision, views } = design.c4
  return {
    id: design.id,
    revision,
    views: [...views, ...design.uml].map((v) => v.id),
    assumptions: [...elements, ...relations].filter((item) => !item.source).map((item) => item.id),
    open: design.questions.filter((q) => !q.decision).map((q) => q.id)
  }
}
/** Der Entwurf im Board ist Datenmaterial, auch dann, wenn er von einem Agenten stammt. */
export function inspectArchitecture(text: string) {
  const parsed = parseCanvas(text)
  if (!parsed.ok) return { problem: { path: '', rule: parsed.reason } }
  const doc = parsed.file.doc
  const raw = asObject(boardEntry(doc, 'architecture'))
  const round = raw['round']
  if (typeof round !== 'number' || !Number.isSafeInteger(round) || round < 1 || round >= Number.MAX_SAFE_INTEGER)
    return { problem: { path: '/metadata', rule: 'not_architecture_board' } }
  if (parts(doc).size !== doc.nodes.length + doc.edges.length) return { problem: { path: '', rule: 'duplicate_id' } }
  const read = readDesign(raw['design'])
  if ('problem' in read) return read
  const base = architectureBoard(read.model, round)
  return { base, doc, model: read.model, round, edits: changes(base, doc) }
}
type Review = Extract<ReturnType<typeof inspectArchitecture>, { doc: CanvasDoc }>
/** Bei Löschen gegen Ändern und verwaisten Kanten ebenfalls anhalten. Der Editor löst diese sonst still auf. */
function collisions(review: Review, next: CanvasDoc, merged: CanvasDoc) {
  const old = parts(review.base)
  const proposal = parts(next)
  const result = parts(merged)
  const ids = review.edits
    .filter(({ id, change }) => {
      if (change === 'removed') return proposal.has(id) && !sameValue(old.get(id), proposal.get(id))
      return !result.has(id) || (old.has(id) && !proposal.has(id))
    })
    .map(({ id }) => id)
  for (const { id } of next.edges) if (!result.has(id) && !old.has(id)) ids.push(id)
  return ids
}
/** Eine neue Fassung darf eine dokumentierte Entscheidung nicht still verlieren. */
function lostDecision(previous: Design, next: Design) {
  const ids = new Set(next.questions.filter((q) => q.decision).map((q) => q.id))
  return previous.questions.find((q) => q.decision && !ids.has(q.id))
}
/** Eine von Hand gesetzte Position hat Vorrang vor den neu berechneten Rasterkoordinaten. */
function keepPositions(review: Review, next: CanvasDoc) {
  const before = parts(review.base)
  const current = parts(review.doc)
  for (const node of next.nodes) {
    const was = before.get(node.id)
    const moved = current.get(node.id)
    if (!was || !moved) continue
    for (const key of ['x', 'y'] as const) {
      const value = moved[key]
      if (typeof value === 'number' && value !== was[key]) node[key] = value
    }
  }
}
export function iterate(design: Design, review?: Review) {
  const round = (review?.round ?? 0) + 1
  const next = architectureBoard(design, round)
  if (!review) return { doc: next, round, changes: [] }
  if (design.id !== review.model.id) return { problem: { path: '/id', rule: 'different_design' } }
  const lost = lostDecision(review.model, design)
  if (lost) return { problem: { path: '/questions', rule: 'missing_decision', id: lost.id } }
  keepPositions(review, next)
  const { doc, conflicts } = mergeCanvas(review.base, review.doc, next)
  const ids = collisions(review, next, doc)
  if (conflicts.length || ids.length) return { problem: { path: '/from', rule: 'review_conflict', conflicts, ids } }
  return { doc, round, changes: changes(review.doc, doc) }
}
