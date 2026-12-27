import { targets } from '../../shared/provider-settings'
import { rulesFor } from './harness-scope'
import type { PrepareTurn } from '../ports/turn-preparation'
import { beforePrompt, redact } from './harness-interceptors'
import type { SessionRegister } from './session-register'

export function prepareSingle(read: SessionRegister['rules']): PrepareTurn {
  return (root, cwd, text, provider) => {
    const rules = rulesFor(read, root, cwd)
    const local = provider === targets.ollama.instanceId
    const checked = beforePrompt(rules, local ? ['time', 'steps'] : ['time'], { prompt: text })
    if ('reason' in checked) return { reason: checked.reason }
    const { prompt, limits, interventions } = checked
    const mask = (value: string) => {
      const copy = redact(value, rules.patterns)
      if (value !== copy && !interventions.includes('redacted')) interventions.push('redacted')
      return copy
    }
    const harness =
      rules.patterns?.length || limits.steps !== undefined
        ? { steps: limits.steps, ...(rules.patterns?.length && { redact: mask }) }
        : undefined
    return { prompt, timeMs: limits.timeMs, interventions, harness }
  }
}
