import * as v from 'valibot'
import { formProblem } from '../form-problem'
import { catalog, kinds, roles, relations } from './catalog'

const id = v.pipe(v.string(), v.regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,47}$/u))
const text = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(100), v.regex(/^[^\r\n]+$/u))
const cell = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(99))
const node = v.strictObject({
  id,
  role: v.picklist(roles),
  label: v.union([text, v.literal('')]),
  details: v.optional(v.pipe(v.array(text), v.maxLength(24)), []),
  at: v.exactOptional(v.strictTuple([cell, cell]))
})
const edge = v.strictObject({ from: id, to: id, relation: v.picklist(relations), label: v.exactOptional(text) })
export const umlSchema = v.strictObject({
  kind: v.picklist(kinds),
  title: text,
  nodes: v.pipe(v.array(node), v.minLength(1), v.maxLength(60)),
  edges: v.pipe(v.array(edge), v.maxLength(120)),
  ticks: v.exactOptional(v.pipe(v.array(text), v.minLength(2), v.maxLength(24)))
})
export type UmlModel = v.InferOutput<typeof umlSchema>
export type Participant = UmlModel['nodes'][number]
export type Link = UmlModel['edges'][number]
const invalid = (path: string, rule: string) => ({ problem: { path, rule } })

function labelIssue(n: Participant) {
  const symbol = ['initial', 'final', 'fork', 'join'].includes(n.role)
  if (symbol) return n.label || n.details.length ? 'symbol_without_text' : undefined
  if (!n.label) return 'label_missing'
  if (n.role === 'lifeline' && n.details.length) return 'label_only'
  if (['lifeline', 'signal'].includes(n.role) && n.label.length > 30) return 'shorten_label'
  if (n.role === 'signal' && n.details.some((value) => value.length > 20)) return 'shorten_state'
  return undefined
}

function nodeIssue(model: UmlModel, n: Participant) {
  if (
    !catalog[model.kind].elements.includes(n.role) &&
    !(n.role === 'note' && !['timing', 'sequence'].includes(model.kind))
  )
    return 'unexpected_role'
  const issue = labelIssue(n)
  if (issue) return issue
  if (n.role === 'signal' && n.details.length !== model.ticks?.length) return 'one_state_per_tick'
  if (n.at && ['timing', 'sequence'].includes(model.kind)) return 'automatic_position'
  if (n.at && model.nodes.some((other) => other !== n && String(other.at) === String(n.at))) return 'occupied_cell'
  return undefined
}

function edgeIssue(model: UmlModel, link: Link, ids: Set<string>) {
  if (!ids.has(link.from) || !ids.has(link.to)) return 'unknown_endpoint'
  if (link.from === link.to) return 'self_link_unsupported'
  if (!catalog[model.kind].links.includes(link.relation)) return 'unexpected_relation'
  if (['sequence', 'communication'].includes(model.kind) && !link.label) return 'message_missing'
  return undefined
}

/** Erst das vollständige Modell prüfen, dann eine neue Datei anlegen. */
export function readUml(input: unknown) {
  const result = v.safeParse(umlSchema, input)
  if (!result.success) return { problem: formProblem(umlSchema, result.issues) }
  const model = result.output
  if ((model.kind === 'timing') !== !!model.ticks) return invalid('/ticks', 'timing_only')
  const ids = new Set<string>()
  for (const [i, n] of model.nodes.entries()) {
    if (ids.has(n.id)) return invalid('/nodes/' + i + '/id', 'duplicate')
    ids.add(n.id)
    const issue = nodeIssue(model, n)
    if (issue) return invalid('/nodes/' + i, issue)
  }
  for (const [i, link] of model.edges.entries()) {
    const issue = edgeIssue(model, link, ids)
    if (issue) return invalid('/edges/' + i, issue)
  }
  return { model }
}
