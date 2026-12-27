/** E26, E42, E153, E355. Eine verweigerte Übergabe erreicht den Anbieter nicht. */
import { expect, it, vi } from 'vitest'
import {
  afterTurn,
  atApproval,
  beforePrompt,
  reachedLimit,
  stricterLimits,
  type HarnessRules,
  type LimitKind,
  type RunLimits
} from '@src/main/sessions/harness-interceptors'

const limits = { steps: 4, timeMs: 2000, costUSD: 0.3 }
const unconstrained = { limits: {}, patterns: [] }
const supported = ['steps', 'time', 'cost'] as const
const prompt = 'Ein Geheimnis'

function fakeBackend(rules: HarnessRules, capabilities: readonly LimitKind[]) {
  const start = vi.fn((limits: RunLimits) => (usage: RunLimits) => reachedLimit(limits, usage))
  const result = beforePrompt(rules, capabilities, { prompt })
  const measure = 'reason' in result ? undefined : start(result.limits)
  return { start, result, measure }
}

it.each([
  ['steps', 'step-limit', { steps: 4 }],
  ['time', 'time-limit', { timeMs: 2000 }],
  ['cost', 'cost-limit', { costUSD: 0.3 }]
] as const)('prüft vor der Übergabe die Fähigkeit %s und danach das Erreichen der Grenze', (kind, reason, usage) => {
  const rules = { ...unconstrained, limits }
  const rejected = fakeBackend(
    rules,
    supported.filter((entry) => entry !== kind)
  )
  expect(rejected.start).not.toHaveBeenCalled()
  expect(rejected.result).toEqual({ reason, interventions: [] })
  const allowed = fakeBackend(rules, supported)
  expect(allowed.start).toHaveBeenCalledWith(limits)
  expect(allowed.measure?.({ steps: 3, timeMs: 1999, costUSD: 0.29 })).toBeUndefined()
  expect(allowed.measure?.(usage)).toBe(kind)
})

it('lässt ohne gesetzte Grenzen auch ein Backend ohne Messwerte zu', () => {
  const allowed = fakeBackend(unconstrained, [])
  expect(allowed.start).toHaveBeenCalledWith({})
  expect(allowed.result).toEqual({ prompt, limits: {}, action: 'send', interventions: [] })
})

it('nimmt je Grenze das Minimum und weitet auch bei einem späteren Wunsch nichts', () => {
  const app = { steps: 4, timeMs: 4000 }
  const folder = { steps: 9, timeMs: 2000, costUSD: 0.3 }
  expect(stricterLimits(app, folder)).toEqual(limits)
  expect(stricterLimits(folder, app)).toEqual(limits)
  const user = { limits: { steps: 10, timeMs: 5000, costUSD: 1 } }
  expect(beforePrompt({ limits, patterns: [] }, supported, { prompt, user })).toMatchObject({
    limits,
    interventions: []
  })
  expect(stricterLimits(limits, { steps: 0 }).steps).toBe(0)
})

it.each([0, -1, 1.5, Infinity, NaN])('reicht ungültige Schrittzahl %s nie als offene Grenze durch', (steps) => {
  const denied = fakeBackend({ limits: { steps }, patterns: [] }, supported)
  expect(denied.result).toMatchObject({ reason: 'step-limit' })
  expect(denied.start).not.toHaveBeenCalled()
})

it('ordnet Regeln, Person und Mini-Brain und protokolliert ausschließlich Eingriffswörter', () => {
  const rules = { limits, patterns: ['Geheimnis'] }
  const result = beforePrompt(rules, supported, {
    prompt,
    ownAgent: true,
    user: { limits: { steps: 2 }, action: 'steer' },
    brain: 'answer'
  })
  expect(result).toMatchObject({
    action: 'send',
    limits: { ...limits, steps: 2 },
    interventions: ['redacted', 'tightened', 'steered']
  })
  expect(JSON.stringify(result)).not.toContain('Geheimnis')
  const ask = { prompt, ownAgent: true, brain: 'answer' as const }
  expect(beforePrompt(rules, supported, ask)).toMatchObject({
    action: 'answer',
    interventions: ['redacted', 'answered']
  })
  expect(beforePrompt(rules, supported, { ...ask, brain: 'queue' })).toMatchObject({
    action: 'queue',
    interventions: ['redacted', 'queued']
  })
  expect(beforePrompt(rules, supported, { ...ask, ownAgent: false })).toMatchObject({
    action: 'send',
    interventions: ['redacted']
  })
  expect(beforePrompt(rules, supported, { ...ask, brain: 'suggest-stop' })).toMatchObject({
    action: 'send',
    interventions: ['redacted', 'stop-suggested']
  })
})

it('lässt bei Freigaben nur die Antwort der Person im bestehenden Rechteprofil zu', () => {
  expect(atApproval(false, 'allow').decision).toBe('deny')
  expect(atApproval(true, 'allow')).toEqual({ decision: 'allow', interventions: ['resolved'] })
  expect(atApproval(true, 'deny').decision).toBe('deny')
  expect(atApproval(true)).toEqual({ decision: 'ask', interventions: [] })
})

it('schwärzt Journal und Log, nie die Antwort des Modells', () => {
  const result = afterTurn(prompt, ['Geheimnis'])
  expect(result.output).toBe(prompt)
  expect(result.journal).not.toContain('Geheimnis')
  expect(result.log).not.toContain('Geheimnis')
  expect(result.interventions).toEqual(['redacted'])
})

it.each([undefined, [''], ['x'.repeat(257)], Array<string>(65).fill('x')].map((patterns) => ({ patterns })))(
  'sperrt bei einer unlesbaren Musterliste (%#)',
  ({ patterns }) => {
    const { result, start } = fakeBackend({ ...unconstrained, patterns }, supported)
    expect(start).not.toHaveBeenCalled()
    expect(result).toEqual({ reason: 'redaction-unavailable', interventions: [] })
    expect(afterTurn(prompt, patterns)).toMatchObject({ output: prompt, journal: '', log: '' })
  }
)
