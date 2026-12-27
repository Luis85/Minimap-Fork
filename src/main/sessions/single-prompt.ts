import { targets } from '../../shared/provider-settings'
import type { AbsolutePath } from '../../shared/brands'
import type { PrepareTurn } from '../ports/turn-preparation'
import { beforePrompt, redact, stricterLimits, type HarnessRules } from './harness-interceptors'
import type { SessionRegister } from './session-register'

/** Eine auswärtige Arbeitskopie kann die Regel des Projekts nur einschränken. */
function rulesFor(read: SessionRegister['rules'], root: AbsolutePath, cwd: AbsolutePath): HarnessRules {
  if (!read) return { limits: {}, patterns: [] }
  const project = read(root)
  if (root === cwd) return project
  const local = read(cwd)
  return {
    limits: stricterLimits(project.limits, local.limits),
    patterns: project.patterns && local.patterns && [...new Set([...project.patterns, ...local.patterns])]
  }
}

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
    const harness = rules.patterns?.length || limits.steps !== undefined
      ? { steps: limits.steps, ...(rules.patterns?.length && { redact: mask }) }
      : undefined
    return { prompt, timeMs: limits.timeMs, interventions, harness }
  }
}
