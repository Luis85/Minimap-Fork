import * as v from 'valibot'
import { localIdSchema as id, filledText } from '../../interactions/ids'
import { c4ModelSchema } from '../../interactions/c4/model'
import { readC4Model } from '../../interactions/c4/read'
import { formProblem } from '../form-problem'
import { readUml, umlSchema } from '../uml/model'

const statement = filledText(200)
export const designQuestion = v.strictObject({
  id,
  view: id,
  question: statement,
  alternatives: v.pipe(v.array(statement), v.minLength(2), v.maxLength(4)),
  recommendation: statement,
  tradeoff: statement,
  decision: v.exactOptional(v.strictObject({ choice: statement, reason: statement, by: filledText(60) }))
})
export const designSchema = v.strictObject({
  id,
  language: v.picklist(['de', 'en']),
  c4: c4ModelSchema,
  uml: v.pipe(v.array(v.strictObject({ id, model: umlSchema })), v.maxLength(6)),
  questions: v.pipe(v.array(designQuestion), v.maxLength(10))
})
export type Design = v.InferOutput<typeof designSchema>
const issue = (path: string, rule: string) => ({ problem: { path, rule } })
function checkQuestions(model: Design, views: Set<string>) {
  const ids = new Set<string>()
  for (const [i, q] of model.questions.entries()) {
    const path = '/questions/' + i
    if (ids.has(q.id)) return issue(path + '/id', 'duplicate_id')
    ids.add(q.id)
    if (!views.has(q.view)) return issue(path + '/view', 'unknown_view')
    const options = new Set(q.alternatives)
    if (options.size !== q.alternatives.length) return issue(path + '/alternatives', 'duplicate_option')
    if (!options.has(q.recommendation)) return issue(path + '/recommendation', 'unknown_option')
    if (q.decision && !options.has(q.decision.choice)) return issue(path + '/decision/choice', 'unknown_option')
  }
  return undefined
}
function checkViews(model: Design) {
  if (model.c4.views.length > 8) return issue('/c4/views', 'max_eight_views')
  for (const [i, view] of model.c4.views.entries()) {
    if (view.kind === 'dynamic') return issue('/c4/views/' + i + '/kind', 'use_uml_sequence')
    if (view.members.length > 12) return issue('/c4/views/' + i + '/members', 'split_view')
  }
  for (const [i, r] of model.c4.relations.entries())
    if (r.from === r.to) return issue('/c4/relations/' + i, 'self_link_unsupported')
  return undefined
}
/** C4 und UML behalten ihre Prüfregeln. Die gemeinsame Hülle verknüpft die Reviewfragen mit Sichten. */
export function readDesign(input: unknown) {
  const parsed = v.safeParse(designSchema, input)
  if (!parsed.success) return { problem: formProblem(designSchema, parsed.issues) }
  const model = parsed.output
  const c4 = readC4Model(model.c4)
  if ('reason' in c4) return issue('/c4' + c4.path, c4.rule)
  const invalidView = checkViews(model)
  if (invalidView) return invalidView
  const views = new Set(model.c4.views.map((vw) => vw.id))
  for (const [i, entry] of model.uml.entries()) {
    if (views.has(entry.id)) return issue('/uml/' + i + '/id', 'duplicate_id')
    views.add(entry.id)
    const result = readUml(entry.model)
    if ('problem' in result) return issue('/uml/' + i + '/model' + result.problem.path, result.problem.rule)
  }
  const invalid = checkQuestions(model, views)
  if (invalid) return invalid
  return { model, hints: c4.hints }
}
