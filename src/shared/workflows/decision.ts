import * as v from 'valibot'
import { sessionIdSchema } from '../brands'
import type { WorkflowNode } from './model'
import type { WorkflowRun } from './journal'
import { promptCompletion, taskSettingsSchema, validFieldValue, type WorkflowField } from './settings'

/** So lang darf ein Grund sein, der im Journal bleibt. */
export const MAX_EVIDENCE = 8192

export type DecisionReceipt = 'done' | 'refused' | 'uncertain'

const text = v.pipe(v.string(), v.trim(), v.nonEmpty())
const count = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const question = v.pipe(
  v.string(),
  v.parseJson(),
  v.strictObject({
    runId: text,
    revision: count,
    invocationId: count,
    nodeId: text,
    sessionId: v.optional(sessionIdSchema)
  })
)
const answer = v.pipe(
  v.string(),
  v.parseJson(),
  v.strictObject({
    questionId: text,
    choice: v.picklist(['accept', 'reject', 'revise']),
    targetId: v.optional(text),
    evidence: v.pipe(text, v.maxLength(MAX_EVIDENCE)),
    values: v.record(text, v.union([v.string(), v.boolean(), v.pipe(v.number(), v.finite())]))
  })
)

export function readDecisionId(id: string) {
  const parsed = v.safeParse(question, id)
  return parsed.success ? parsed.output : undefined
}

/** Der Grund einer Antwort, getrennt von den Werten für die Ablaufsteuerung. */
export function decisionEvidence(raw: string) {
  const parsed = v.safeParse(answer, raw)
  return parsed.success ? parsed.output.evidence : undefined
}

/** Was ein Mensch wählte, auch wo „nein“ den Schritt nicht ablehnt, sondern sein Ergebnis ist. */
export function decisionChoice(raw: string) {
  const parsed = v.safeParse(answer, raw)
  return parsed.success ? parsed.output.choice : undefined
}

/**
 * Das Feld, dessen Wert die Wahl selbst ist (`verdict: true`, checks/16): Ja wird `true`, nein `false`, und beides
 * schließt den Schritt ab. Nur an einem Schritt für einen Menschen; ohne es lehnt „nein“ den Schritt ab.
 */
function verdictOf(node: WorkflowNode): string | undefined {
  if (node.kind !== 'human') return undefined
  const parsed = v.safeParse(taskSettingsSchema, node.settings ?? {})
  return parsed.success
    ? parsed.output.outputs.find((field) => field['verdict'] === true && field.type === 'boolean')?.name
    : undefined
}

export function decisionFields(node: WorkflowNode) {
  const parsed = v.safeParse(taskSettingsSchema, node.settings ?? {})
  if (!parsed.success) return undefined
  const fields = new Map<string, WorkflowField>()
  for (const field of [...(parsed.output.humanFields ?? []), ...parsed.output.outputs]) {
    const previous = fields.get(field.name)
    if (previous && previous.type !== field.type) return undefined
    if (field['secret'] || field['sensitive'] || field['secretRef']) return undefined
    fields.set(field.name, { ...field, required: previous?.required || field.required })
  }
  const verdict = verdictOf(node)
  return [...fields.values()].filter(({ name }) => name !== verdict)
}

export function revisionChoices(run: WorkflowRun, node: WorkflowNode) {
  const state = run.checkpoints.at(-1)?.state
  if (!state || state.tokens.length !== 1 || state.pending.length !== 1) return []
  const completed = new Set(state.completed)
  return run.definition.nodes.filter((n) => completed.has(n.id) && n.parentId === node.parentId)
}

/** Ob es zu jedem Wert ein Feld gibt, jeder zu seinem passt und kein nötiger fehlt. */
function areDeclared(fields: ReturnType<typeof decisionFields>, values: Readonly<Record<string, unknown>>): boolean {
  if (!fields) return false
  const names = new Set(fields.map((f) => f.name))
  if (Object.keys(values).some((key) => !names.has(key))) return false
  return fields.every(({ name, type, required }) =>
    values[name] === undefined ? !required : validFieldValue(type, values[name])
  )
}

/** Nur erklärte Werte erreichen die Ablaufsteuerung. Den Grund liest `decisionEvidence` fürs Journal. */
export function readDecision(run: WorkflowRun, node: WorkflowNode, questionId: string, raw: string) {
  const parsed = v.safeParse(answer, raw)
  if (!parsed.success || parsed.output.questionId !== questionId) return undefined
  const response = parsed.output
  const verdict = verdictOf(node)
  if (response.choice === 'reject')
    return verdict ? ({ kind: 'complete', outputs: { [verdict]: false } } as const) : ({ kind: 'reject' } as const)
  if (response.choice === 'revise') {
    const target = revisionChoices(run, node).find((n) => n.id === response.targetId)
    return target ? ({ kind: 'revise', targetId: target.id, safeToRepeat: true } as const) : undefined
  }
  // Auch ein Schritt mit geprüften Bedingungen: Ein Mensch schließt ihn ab, wenn er ihn braucht (workflows/73).
  if (node.kind === 'prompt' && !promptCompletion(node.settings?.['completion'])) return undefined
  if (!areDeclared(decisionFields(node), response.values)) return undefined
  return { kind: 'complete', outputs: { ...response.values, ...(verdict && { [verdict]: true }) } } as const
}

/** Die Antwort auf die offene Frage nach einem Urteil; ohne Wert fragt der Lauf gerade nach keinem. */
export function verdictAnswer({ definition, checkpoints }: WorkflowRun, passed: boolean, evidence: string) {
  const last = checkpoints.at(-1)
  const asked = last?.state.pending.find(({ status, nodeId }) => {
    const node = definition.nodes.find(({ id }) => id === nodeId)
    return status === 'waiting' && !!node && verdictOf(node) !== undefined
  })
  if (!last || !asked?.questionId) return undefined
  const { questionId, invocationId } = asked
  const choice = passed ? 'accept' : 'reject'
  return {
    ...{ sequence: last.sequence, invocationId, questionId },
    answer: JSON.stringify({ questionId, choice, evidence, values: {} })
  }
}
