/** Regeln für einen nativen Turn. Die Einschätzung bezieht sich auf den tatsächlich übergebenen Inhalt. */
import type { NativeRunInput, NativeAgentProvider } from '../ports/native-agent-provider'
import type { AbsolutePath } from '../../shared/brands'
import { imageNameOf } from '../../shared/sessions/native-context'
import type { NativeEvent } from '../../shared/sessions/native-session'
import { rulesFor } from './harness-scope'
import type { NativeEntry } from './native-store'
import { beforePrompt, redact, type HarnessRules, type Intervention } from './harness-interceptors'

export type RulesFor = (root: AbsolutePath) => HarnessRules
export function expiredEvent(event: NativeEvent): NativeEvent {
  if (event.kind !== 'interrupted' && event.kind !== 'completed' && event.kind !== 'failed') return event
  const { sessionId, sequence, runId } = event
  return {
    sessionId,
    sequence,
    runId,
    kind: 'failed',
    reason: 'time-limit',
    reusable: event.kind !== 'failed' || event.reusable
  }
}

const observed = new WeakMap<object, { run: string; actions: Set<Intervention> }>()

export function interventionsOf(entry: object, run: string): Intervention[] {
  const state = observed.get(entry)
  return state?.run === run ? [...state.actions] : []
}

export function nativeGuard(entry: NativeEntry, provider: NativeAgentProvider, rules?: RulesFor) {
  const read = () => rulesFor(rules, entry.environment, entry.cwd)
  const allowed = provider.supportsStepLimit ? (['steps', 'time'] as const) : (['time'] as const)
  function text(value: string) {
    const checked = beforePrompt(read(), allowed, { prompt: value })
    if ('reason' in checked) return checked
    if (checked.prompt !== value) observed.get(entry)?.actions.add('redacted')
    return { value: checked.prompt }
  }
  function prepare(input: NativeRunInput) {
    const policy = read()
    const checked = beforePrompt(policy, allowed, input)
    if ('reason' in checked) return checked
    const actions = new Set(checked.interventions)
    observed.set(entry, { run: input.runId, actions })
    const mask = (value: string) => {
      const copy = redact(value, policy.patterns)
      if (value !== copy) actions.add('redacted')
      return copy
    }
    const { steps, timeMs } = checked.limits
    const protect = !!policy.patterns?.length
    const value: NativeRunInput = {
      ...input,
      prompt: checked.prompt,
      ...(protect && {
        references: input.references.map((ref) => ('text' in ref ? { ...ref, text: mask(ref.text) } : ref)),
        ...(input.contents && {
          contents: input.contents.map((part) => {
            const ref = input.references[part.index]
            return ref && imageNameOf(ref) ? part : { ...part, text: mask(part.text) }
          })
        })
      }),
      ...(provider.supportsStepLimit &&
        (protect || steps !== undefined) && { harness: { steps, ...(protect && { redact: mask }) } })
    }
    return { value, timeMs }
  }
  return { prepare, text, time: () => read().limits.timeMs }
}
