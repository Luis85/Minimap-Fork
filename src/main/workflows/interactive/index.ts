import * as v from 'valibot'
import type { AbsolutePath, SessionId } from '../../../shared/brands'
import { fillReferences } from '../../../shared/workflows/bindings'
import { readDecision, readDecisionId } from '../../../shared/workflows/decision'
import { confirmedPrompt } from '../../../shared/workflows/settings'
import { withOutputRequest } from '../../../shared/workflows/proposal'
import type { PromptTextOf } from '../../../shared/prompts/text-of'
import type { AccountHoldReason } from '../../../shared/cli-calls/types'
import { taskEffect, permitsSessionReuse, type TaskEffect } from '../../../shared/workflows/effects'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { WorkflowDefinition, WorkflowNode } from '../../../shared/workflows/model'
import { promptAgent } from '../../../shared/workflows/prompt-agent'
import type { ProviderTarget } from '../../../shared/sessions/provider-target'
import type { WindowConnection } from '../../ports/connection'
import type { WorkflowExecution, WorkflowExecutor, WorkflowOutcome } from '../executor'

const options = v.object({
  skill: v.optional(v.pipe(v.string(), v.regex(/^[a-zA-Z0-9._-]+$/u)))
})
export interface PromptRequest extends v.InferOutput<typeof options> {
  takeWriter?: WorkflowExecution['takeWriter']
  /** Womit eine neue Session startet; bei einer bestehenden steht der Anbieter mit ihr fest. */
  provider?: ProviderTarget | undefined
  /** Modell und Aufwand im Wortlaut des Anbieters: Nur er prüft sie (workflows/82). */
  model?: string | undefined
  effort?: string | undefined
  environment: AbsolutePath
  cwd?: AbsolutePath | undefined
  page: WindowConnection
  prompt: string
  target: string
  readOnly: boolean
  reuse?: { level: 'full'; nodeId: string; runId: string; invocationId: number } | undefined
  stillAllowed: () => Promise<boolean>
  signal?: AbortSignal | undefined
  /** Der Nutzer wiederholt einen Schritt, den ein Limit anhielt (mehrere-konten/08). */
  pastLimit?: boolean | undefined
}
interface Port {
  /** Der Anbieter des Auftrags aus dem Register, wenn er gerade starten kann. */
  agentFor(environment: AbsolutePath, definition: WorkflowDefinition, node: WorkflowNode): ProviderTarget | undefined
  /** Die Prompttexte in der Sprache der App (ADR 0046). */
  text: PromptTextOf
  /** `unsupported-session`: Die Eingabe der Session erkennt Minimap nicht; es hat nichts gesendet (sessions/94). */
  send(
    request: PromptRequest
  ): Promise<
    | { sessionId: SessionId }
    | { reason: 'fail' | 'unknown' | 'unsupported-session' | 'checkout-busy' | AccountHoldReason }
  >
}

/** Nur bestätigte Promptaufgaben desselben Laufs zählen. Ein verworfener Zweig ist keine Vorgabe. */
function previous(run: WorkflowRun) {
  const completed = new Set(run.checkpoints.at(-1)?.state.completed)
  for (const point of run.checkpoints.toReversed()) {
    if (point.kind !== 'answer' || point.decision !== 'accept' || !point.questionId) continue
    const id = readDecisionId(point.questionId)
    if (!id?.sessionId || id.runId !== run.runId || !completed.has(id.nodeId)) continue
    if (id.revision !== run.checkpoints.at(-1)?.state.revision) continue
    const waiting = run.checkpoints[point.sequence - 2]?.state.pending.find(
      (p) => p.invocationId === point.invocationId
    )
    if (waiting?.questionId === point.questionId && waiting.nodeId === id.nodeId && waiting.status === 'waiting')
      return id.sessionId
  }
  return undefined
}
function promptOf(input: WorkflowExecution, text: PromptTextOf) {
  const raw = input.node.settings?.['prompt']
  if (typeof raw !== 'string' || !raw.trim()) return undefined
  const values = input.run.checkpoints.at(-1)?.state.values
  if (!values) return undefined
  const filled = fillReferences(raw, (name) =>
    Object.hasOwn(values, name) ? { value: String(values[name]) } : { reason: 'unknown' }
  )
  return 'reason' in filled ? undefined : withOutputRequest(input.node, filled.text, text)
}
function ask(input: WorkflowExecution, sessionId?: SessionId): WorkflowOutcome {
  const { runId, revision, invocationId, nodeId } = input.command
  return { kind: 'ask', questionId: JSON.stringify({ runId, revision, invocationId, nodeId, sessionId }) }
}
function answer(input: WorkflowExecution): WorkflowOutcome {
  const { questionId, run, node, command } = input
  if (!questionId || command.kind !== 'resume') return { kind: 'unknown' }
  const point = run.checkpoints.find((p) => p.issued.includes(command.invocationId))
  const id = readDecisionId(questionId)
  if (!id || point?.kind !== 'answer' || point.questionId !== questionId) return { kind: 'unknown' }
  if (id.runId !== run.runId || id.revision !== command.revision || id.nodeId !== node.id) return { kind: 'unknown' }
  const waiting = run.checkpoints[point.sequence - 2]?.state.pending.find((p) => p.invocationId === point.invocationId)
  if (waiting?.questionId !== questionId || waiting.nodeId !== node.id) return { kind: 'unknown' }
  return readDecision(run, node, questionId, command.answer) ?? { kind: 'ask', questionId }
}
function resolveTarget(run: WorkflowRun, target: string) {
  if (target !== 'previous') return target
  const prior = previous(run)
  return prior ? 'selected:' + prior : undefined
}

/** Anbieter, Modell und Aufwand einer neuen Session. */
function startAgent({ agentFor }: Port, { environment, node, run }: WorkflowExecution) {
  const agent = promptAgent(run.definition, node)
  const provider = agentFor(environment, run.definition, node)
  return agent && provider ? { model: agent.model, effort: agent.effort, provider } : undefined
}

/** Ob dieser Schritt zuletzt am Limit wartete: Weiter geht es nur, weil der Nutzer ihn wiederholt. */
function pastLimit({ run }: WorkflowExecution): boolean {
  const last = run.checkpoints.findLast(({ kind }) => ['blocked', 'complete', 'ask', 'fail'].includes(kind))
  return last?.blockedBy === 'rate-limited'
}

function preparedPrompt(port: Port, input: WorkflowExecution, effect: TaskEffect): PromptRequest | undefined {
  const { node, run, page, environment, signal, stillAllowed } = input
  const prompt = promptOf(input, port.text)
  const config = v.safeParse(options, { ...run.definition.settings, ...node.settings })
  if (effect.right !== 'prompt' || !page || !prompt || !config.success || signal?.aborted || !stillAllowed)
    return undefined
  const target = resolveTarget(run, effect.target)
  if (!target) return undefined
  const agent = target === 'new' ? startAgent(port, input) : {}
  if (!agent) return undefined
  const reuse = permitsSessionReuse(node, effect)
  return {
    ...(input.takeWriter && { takeWriter: input.takeWriter }),
    reuse: reuse
      ? { level: 'full', nodeId: node.id, runId: run.runId, invocationId: input.command.invocationId }
      : undefined,
    ...config.output,
    ...agent,
    environment,
    ...(input.cwd && input.cwd !== environment && { cwd: input.cwd }),
    page,
    prompt,
    target,
    stillAllowed,
    readOnly: effect.level === 'read-only',
    pastLimit: pastLimit(input),
    signal
  }
}

function notSent({ reason }: Extract<Awaited<ReturnType<Port['send']>>, { reason: string }>): WorkflowOutcome {
  if (reason === 'unsupported-session') return { kind: 'fail', blockedBy: reason }
  return reason === 'fail' || reason === 'unknown' ? { kind: reason } : { kind: 'reject', blockedBy: reason }
}

async function execute(port: Port, input: WorkflowExecution): Promise<WorkflowOutcome> {
  const { node, run } = input
  if (node.kind === 'prompt' && !confirmedPrompt(node.settings?.['completion'])) return { kind: 'reject' }
  if (input.command.kind === 'resume') return answer(input)
  const effect = taskEffect(run.definition, node)
  if ('reason' in effect) return { kind: 'fail' }
  if (effect.right === 'human') return ask(input)
  const request = preparedPrompt(port, input, effect)
  if (!request) return { kind: 'fail' }
  if (request.target !== 'new' && !request.reuse) return { kind: 'reject' }
  const result = await port.send(request)
  if ('sessionId' in result) return ask(input, result.sessionId)
  return notSent(result)
}

/** Aufruf ausschließlich nach dem dauerhaften Anspruch durch WorkflowPolicy.perform. */
export function createInteractiveExecutor(port: Port): WorkflowExecutor {
  return {
    available: (node) => node.kind === 'prompt' || node.kind === 'human',
    execute: async (input) => ({ value: await execute(port, input) })
  }
}
