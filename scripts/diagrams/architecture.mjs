import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { DEFAULT_LAYOUT } from '../../src/shared/canvas/model.ts'
import { serializeCanvas } from '../../src/shared/canvas/serialize.ts'
import { readDesign } from '../../src/shared/diagrams/architecture/model.ts'
import { inspectArchitecture, iterate, summary } from '../../src/shared/diagrams/architecture/review.ts'
import { checkSources } from './sources.mjs'
import { writeNew } from './whiteboard.mjs'

const bad = (problem) => ({ exitCode: 1, result: { ok: false, problem } })
const ok = (result) => ({ exitCode: 0, result: { ok: true, ...result } })
async function evidence({ elements, relations, revision }, root) {
  const sources = [...elements, ...relations]
  const report = await checkSources({ revision, diagrams: new Map([['c4', { sources }]]) }, resolve(root))
  return report
}
async function review(text, out) {
  const read = inspectArchitecture(text)
  if ('problem' in read) return bad(read.problem)
  const { model, round, edits } = read
  const result = { ok: true, ...summary(model), round, edits, questions: model.questions }
  return out ? writeNew(out, JSON.stringify(model, null, 2) + '\n', result, '.json') : ok(result)
}
async function create(text, { out, from, root }) {
  const read = readDesign(JSON.parse(text))
  if ('problem' in read) return bad(read.problem)
  const prior = from ? inspectArchitecture(await readFile(from, 'utf8')) : undefined
  if (prior && 'problem' in prior) return bad(prior.problem)
  const next = iterate(read.model, prior)
  if ('problem' in next) return bad(next.problem)
  const report = root ? await evidence(read.model.c4, root) : undefined
  const result = {
    ok: true,
    ...summary(read.model),
    round: next.round,
    changes: next.changes,
    hints: read.hints,
    evidence: report
  }
  if (!out) return ok(result)
  return writeNew(out, serializeCanvas({ doc: next.doc, layout: DEFAULT_LAYOUT }), result, '.canvas')
}
export async function architecture(command, file, options) {
  if (!file) return { exitCode: 2, result: { error: 'Expected a file. See docs/howto/architecture-board.md' } }
  try {
    const text = await readFile(file, 'utf8')
    return command === 'review' ? await review(text, options.out) : await create(text, options)
  } catch (error) {
    return bad({ path: '', rule: error instanceof SyntaxError ? 'json' : 'read_failed' })
  }
}
