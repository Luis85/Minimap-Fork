/**
 * Starten und Einschalten, wie das Fenster es tut (workflow-board/89): erst erteilen, dann rufen. Lehnt schon das Erteilen
 * ab, ist das die Antwort, und nichts startet.
 */
import type { WorkflowRuns } from '@src/main/ports/workflow-runs'
import type { RunActivation, RunGrant, RunStart } from '@src/shared/contract/workflow-runs'
import type { EffectPlan } from '@src/shared/workflows/effects'

/** Ein Plan mit den Rechten, die der Mensch angekreuzt hat, auch für aufgerufene Workflows. */
interface Agreed {
  plan: EffectPlan
  keys: string[]
  calls?: { plan: EffectPlan; keys: string[] }[]
}
type Granting = Pick<WorkflowRuns, 'grant'>

export const grantOf = ({ plan: { id, version, file }, keys, calls }: Agreed): RunGrant => ({
  ...{ kind: 'version', id, version, file, keys },
  ...(calls && { calls: calls.map((item) => ({ file: item.plan.file, keys: item.keys })) })
})

export async function startGranted(
  runs: Granting & Pick<WorkflowRuns, 'start'>,
  { keys, calls, ...input }: Agreed & RunStart
) {
  const granted = await runs.grant(grantOf({ plan: input.plan, keys, ...(calls && { calls }) }))
  return 'reason' in granted ? granted : runs.start(input)
}

export async function activateGranted(
  runs: Granting & { triggers: Pick<WorkflowRuns, 'activate'> },
  { keys, calls, ...input }: Agreed & RunActivation
) {
  const granted = await runs.grant(grantOf({ plan: input.plan, keys, ...(calls && { calls }) }))
  return 'reason' in granted ? granted : runs.triggers.activate(input)
}
