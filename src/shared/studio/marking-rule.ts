import { createEcsRegistry } from './ecs-registry'

export const THRESHOLDS = { auto: 90, gap: 30, suggest: 45 } as const
const version = { major: 1, minor: 0 }
const registry = createEcsRegistry()
registry.register('studio', [
  {
    owner: 'studio',
    name: 'candidate',
    kind: 'component',
    version,
    schema: [
      { name: 'score', type: 'number' },
      { name: 'keyed', type: 'boolean' }
    ],
    inputs: [],
    outputs: [],
    capabilities: []
  },
  {
    owner: 'studio',
    name: 'assignTarget',
    kind: 'system',
    version,
    schema: Object.keys(THRESHOLDS).map((name) => ({ name, type: 'number' })),
    inputs: ['candidate'],
    outputs: ['state'],
    capabilities: []
  }
])

export const markingDefinition = registry.find('studio:assignTarget')
export const candidateDefinition = registry.find('studio:candidate')
export type MarkingDecision = 'attached' | 'suggested' | 'ambiguous' | 'missing'

// Nur der Abstand ist anpassbar. Die ausführbare Fassung entsteht einmal je
// Aufrufgruppe, damit ein Wechsel während der Messung keine Ziele vermischt.
export function markingRule(gap: number) {
  const minimum = Number.isSafeInteger(gap) && gap >= 0 && gap <= 100 ? gap : THRESHOLDS.gap
  const block = registry.read(
    JSON.stringify({
      id: 'studio:assignTarget',
      version,
      payload: { ...THRESHOLDS, gap: minimum }
    })
  )
  const values = 'values' in block ? block.values : THRESHOLDS
  const auto = Number(values.auto)
  const suggest = Number(values.suggest)
  const distance = Number(values.gap)
  return (top: number, second: number | undefined, keyed: boolean): MarkingDecision => {
    if (top < suggest) return 'missing'
    const delta = top - (second ?? 0)
    if (keyed && top >= auto && delta >= distance) return 'attached'
    if (second !== undefined && second >= suggest && delta < distance) return 'ambiguous'
    return 'suggested'
  }
}

export const standardMarking = markingRule(THRESHOLDS.gap)
export function markingDecision(top: number, second: number | undefined, keyed: boolean, gap: number) {
  return markingRule(gap)(top, second, keyed)
}
