import type { CalledWorkflow, RunGrant } from '../../../shared/contract/workflow-runs'
import type { EffectPlan } from '../../../shared/workflows/effects'

/** Die ausgewählten Rechte je Datei eines aufgerufenen Workflows (workflows/64). */
export type CalledKeys = Record<string, string[]>

export function complete({ plan, granted }: CalledWorkflow, chosen: CalledKeys) {
  return granted || plan.permissions.every((p) => chosen[plan.file]?.includes(p.key))
}

export function missingCalls(calls: CalledWorkflow[], chosen: CalledKeys) {
  return calls.some((item) => !complete(item, chosen))
}

/**
 * Was der Mensch vor einem Start oder beim Einschalten erteilt (workflow-board/89): die gewählten Rechte der Fassung und,
 * was an aufgerufenen Workflows auf diesem Gerät noch nicht freigegeben ist.
 */
export const grantOf = (
  { id, version, file }: EffectPlan,
  keys: readonly string[],
  calls: readonly CalledWorkflow[],
  chosen: CalledKeys
): RunGrant => ({
  ...{ kind: 'version', id, version, file, keys: [...keys] },
  calls: calls
    .filter((item) => !item.granted)
    .map(({ plan }) => ({ file: plan.file, keys: [...(chosen[plan.file] ?? [])] }))
})
