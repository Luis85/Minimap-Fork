import type { InferOutput } from 'valibot'
import type { conversation, NativeDraft } from '../../../shared/contract/native'
import {
  maxPlanSteps,
  maxStepLength,
  planRunning,
  remainingSteps,
  validSteps,
  type NativePlan
} from '../../../shared/sessions/native-plan'
import type { NativeEvent } from '../../../shared/sessions/native-session'
import { permittedNativeProfiles, type NativeCapabilities } from '../../../shared/sessions/native-provider'
import type { Draft, capture } from './native-queue'

type Step = NativePlan['steps'][number]
type Turn = InferOutput<typeof conversation>['history'][number]
type Settings = NativeDraft['options']

const pendingDraftStarts = new WeakMap<NativePlan, Pick<NativePlan, 'commandId' | 'goal'>>()

export function canImplement(plan: NativePlan, options: Settings | undefined, data: NativeCapabilities | undefined) {
  if (!data || options?.profile !== 'approval' || planRunning(plan) || !validSteps(plan)) return false
  return (
    permittedNativeProfiles(data).includes('approval') &&
    (!options.shell || data.features['command-approval'] === 'confirmed')
  )
}

export function beginPlan(
  draft: Draft,
  message: ReturnType<typeof capture>,
  commandId: string,
  implement: boolean,
  capabilities?: NativeCapabilities
) {
  const plan = draft.plan
  if (implement) {
    if (!plan || !canImplement(plan, draft.options, capabilities)) return false
    message.text = remainingSteps(plan)
    message.planAction = 'implement'
    message.attachments = []
    message.quote = ''
    message.references = []
    plan.commandId = commandId
    plan.phase = 'implementing'
  } else {
    if (plan || !draft.planning || !capabilities || !permittedNativeProfiles(capabilities).includes('read-only'))
      return false
    message.planAction = 'draft'
    message.options = { profile: 'read-only', model: message.options.model, effort: message.options.effort }
    draft.plan = { commandId, goal: message.text, steps: [], phase: 'drafting' }
  }
  draft.planning = false
  return true
}

export function rejectPlan(plan: NativePlan | undefined, commandId: string) {
  if (plan?.commandId !== commandId) return
  pendingDraftStarts.delete(plan)
  if (planRunning(plan)) plan.phase = 'unconfirmed'
}

export function setPlanStep(plan: NativePlan, index: number, step: Step) {
  if (planRunning(plan) || index > plan.steps.length || index >= maxPlanSteps) return
  pendingDraftStarts.delete(plan)
  plan.steps[index] = step
  if (plan.phase === 'reported') plan.phase = 'review'
}

export function editSteps(steps: Step[], index: number, direction: -1 | 0 | 1) {
  const current = steps[index]
  if (!current) return
  if (!direction) {
    steps.splice(index, 1)
    return
  }
  const target = index + direction
  if (!steps[target]) return
  steps.splice(index, 1)
  steps.splice(target, 0, current)
}

function plannedStep(line: string) {
  const text = /^\s*(?:[-*+]\s+\[[ xX]\]|\d+[.)])\s+(.+)$/.exec(line)?.[1]?.trim()
  if (text) return { text, done: false }
}

function finish(plan: NativePlan, partial: boolean) {
  if (plan.phase === 'drafting') {
    plan.phase = partial ? 'partial' : plan.steps.length ? 'review' : 'incomplete'
    return
  }
  plan.phase = plan.steps.every((step) => step.done) ? 'reported' : 'incomplete'
}

function onLine(plan: NativePlan, line: string, steps: Step[]) {
  if (plan.phase === 'drafting') {
    const step = plannedStep(line)
    if (!step) return
    if (step.text.length > maxStepLength || steps.length >= maxPlanSteps) return 'partial'
    steps.push(step)
    return
  }
  const number = /^\s*[-*]\s+\[[xX]\]\s+(\d{1,2})\s*$/.exec(line)?.[1]
  const step = steps[Number(number) - 1]
  if (step) step.done = true
}

/** Die Anzeige bleibt bis zur Bestätigung vorsichtig. Die Sicherung darf deshalb
 * den gewählten Entwurf nicht schon nach 180 ms als endgültig unbestätigt ersetzen. */
export function pendingPlanStart(plan: NativePlan) {
  const pending = pendingDraftStarts.get(plan)
  return (
    plan.phase === 'unconfirmed' &&
    pending?.commandId === plan.commandId &&
    pending.goal === plan.goal &&
    !plan.steps.length
  )
}

function confirmDraftStart(plan: NativePlan, turn: Turn | undefined) {
  const samePlan = pendingPlanStart(plan)
  // Ein älterer Stand gleicher Sequenz kennt die vorläufige Startzeile noch nicht.
  if (samePlan && (!turn || (turn.prompt === plan.goal && !turn.events.length))) return false
  pendingDraftStarts.delete(plan)
  const start = turn?.events[0]
  return samePlan && turn?.prompt === plan.goal && start?.kind === 'started' && start.config.profile === 'read-only'
}

/** Fortschritt gehört nur zur Antwort auf die gesendete Plan-ID. Eine leere Verlaufszeile kann
 *  ihren Start nachliefern, solange derselbe Planentwurf unverändert geblieben ist. */
export function planMonitor(draft: Draft) {
  let monitored: NativePlan | undefined
  let run: { id: string; plan: NativePlan; commandId: string } | undefined
  let rest = ''
  let code = false
  let partial = false
  let generated: Step[] = []
  function line(plan: NativePlan, value: string) {
    if (/^\s*(?:```|~~~)/.test(value)) code = !code
    else if (!code && onLine(plan, value, plan.phase === 'drafting' ? generated : plan.steps) === 'partial')
      partial = true
  }
  function append(event: NativeEvent) {
    const plan = draft.plan
    if (!run || plan !== run.plan || plan.commandId !== run.commandId || !planRunning(plan)) return
    if ('runId' in event && event.runId !== run.id) return
    if (event.kind === 'text-delta') {
      const lines = (rest + event.text).split('\n')
      rest = (lines.pop() ?? '').slice(0, maxStepLength + 50)
      for (const value of lines) line(plan, value)
      return
    }
    if (!['completed', 'interrupted', 'failed', 'connection-lost', 'closed'].includes(event.kind)) return
    if (rest) line(plan, rest)
    if (plan.phase === 'drafting') plan.steps = generated
    if (event.kind === 'completed') finish(plan, partial)
    else if (event.kind === 'interrupted' || event.kind === 'failed') plan.phase = event.kind
    else plan.phase = 'unconfirmed'
    run = undefined
  }
  function reset(history: Turn[]) {
    run = undefined
    const plan = draft.plan
    if (monitored && monitored !== plan) pendingDraftStarts.delete(monitored)
    monitored = plan
    if (!plan) return
    const turn = history.find((turn) => turn.commandId === plan.commandId)
    if (!planRunning(plan)) {
      if (!confirmDraftStart(plan, turn)) return
      plan.phase = 'drafting'
    }
    const start = turn?.events.find((event) => event.kind === 'started')
    if (!turn || !start) {
      if (turn?.events.length === 0 && plan.phase === 'drafting' && !plan.steps.length && turn.prompt === plan.goal)
        pendingDraftStarts.set(plan, { commandId: plan.commandId, goal: plan.goal })
      plan.phase = 'unconfirmed'
      return
    }
    run = { id: start.runId, plan, commandId: plan.commandId }
    rest = ''
    code = false
    partial = false
    generated = []
    for (const event of turn.events) append(event)
  }
  return { append, reset }
}
