/** Der Stand, an dem ein Lauf noch auf etwas wartet oder weitergeht; der Takt fragt nur solche Läufe. */
import type { WorkflowCheckpoint, WorkflowRun } from '../../../shared/workflows/journal'

const ENDED: readonly string[] = ['stopped', 'cancelled', 'completed']
const RESTING: readonly string[] = ['paused', ...ENDED]

/** Der Lauf geht nicht mehr weiter; ein Abgleich räumt dort nur noch auf. */
export const hasEnded = ({ checkpoints }: Pick<WorkflowRun, 'checkpoints'>): boolean =>
  ENDED.includes(checkpoints.at(-1)?.state.status ?? '')

/** Der letzte Prüfpunkt eines Laufs; `undefined`, wenn der Lauf ruht: von einem Menschen angehalten oder zu Ende. */
export function openPoint({ checkpoints }: Pick<WorkflowRun, 'checkpoints'>): WorkflowCheckpoint | undefined {
  const last = checkpoints.at(-1)
  return last && !RESTING.includes(last.state.status) ? last : undefined
}
