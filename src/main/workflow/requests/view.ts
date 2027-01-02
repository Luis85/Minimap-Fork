/** Was der Mensch an einer Bitte sieht (checks/11): dieselben Rechte wie im Startdialog und die geänderten Dateien. Rein. */
import type { CalledWorkflow } from '../../../shared/contract/workflow-runs'
import type { EffectPlan } from '../../../shared/workflows/effects'
import type { ChangedSource, GrantRequest } from '../../../shared/workflows/grant-requests'
import type { WorkflowDefinition } from '../../../shared/workflows/model'
import type { WorkflowSource } from '../../ports/contributed-workflows'
import type { StoredApproval } from './storage'

/** So viele Zeichen zeigt eine Bitte über alle Dateien; das Handy lädt sie auf einmal. */
const MOST_TEXT = 100_000

const rightsIn = (plan: EffectPlan, { name, id, nodes }: WorkflowDefinition): GrantRequest['rights'] =>
  plan.permissions.map(({ right, target, level, provider, nodeIds }) => ({
    ...{ workflow: name || id, right, target, level },
    ...(provider && { provider }),
    steps: nodeIds.map((node) => nodes.find((one) => one.id === node)?.name || node)
  }))

/** Die Rechte der Fassung und der aufgerufenen, die noch keine Freigabe haben. */
export const rightsOf = (
  own: { plan: EffectPlan; granted: boolean; definition: WorkflowDefinition },
  calls: readonly CalledWorkflow[]
): GrantRequest['rights'] => [own, ...calls].flatMap((one) => (one.granted ? [] : rightsIn(one.plan, one.definition)))

/** Teilt die Zeichen, die eine Bitte zeigt, der Reihe nach auf ihre Dateien auf. */
function limitedTo(most: number) {
  let left = most
  const shown = (text: string) => {
    const part = text.slice(0, left)
    left -= part.length
    return part
  }
  return (path: string, before: string | undefined, after: string): ChangedSource => {
    const cut = after.length + (before?.length ?? 0) > left
    return {
      ...{ path, after: shown(after) },
      ...(before !== undefined && { before: shown(before) }),
      ...(cut && { cut })
    }
  }
}

/** Nur, was sich gegenüber der letzten Freigabe unterscheidet; jede Datei einmal. */
export function changedSources(
  parts: readonly { workflow: string; sources: readonly WorkflowSource[] }[],
  approvals: readonly StoredApproval[],
  secret: (text: string) => boolean
): { sources: ChangedSource[]; approvedAt?: number } {
  const found = new Map<string, ChangedSource>()
  const times: number[] = []
  const limited = limitedTo(MOST_TEXT)
  for (const { workflow, sources } of parts) {
    const approved = approvals.find((one) => one.workflow === workflow)
    if (approved) times.push(approved.at)
    for (const { path, text: after } of sources) {
      const before = approved?.sources.find((one) => one.path === path)?.text
      if (before === after || found.has(path)) continue
      const withheld = secret(after) || secret(before ?? '')
      found.set(path, withheld ? { path, withheld } : limited(path, before, after))
    }
  }
  return { sources: [...found.values()], ...(times.length && { approvedAt: Math.max(...times) }) }
}
