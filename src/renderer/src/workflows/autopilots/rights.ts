/** Was ein Autopilot ohne Rückfrage darf, in Worten (workflows/76): eine Zeile je Recht, gleiche nur einmal. */
import { taskEffect, type EffectPlan } from '../../../../shared/workflows/effects'
import type { WorkflowDefinition } from '../../../../shared/workflows/model'
import { texts } from './texts'

type Permission = EffectPlan['permissions'][number]
/** Ein gezeigtes Recht. `key` hat es erst, wenn Minimap den Plan der veröffentlichten Fassung kennt. */
export type ShownRight = Pick<Permission, 'right' | 'target' | 'level'> & { readonly key?: string }

const TASKS: readonly string[] = ['agent', 'prompt', 'human', 'service', 'call']

/**
 * Die Rechte einer Definition, die noch nicht im Projekt liegt, etwa einer Vorlage. Vor dem Einschalten vergleicht
 * `agreed` sie mit dem echten Plan.
 */
export function plannedRights(definition: WorkflowDefinition): ShownRight[] {
  return definition.nodes
    .filter(({ kind }) => TASKS.includes(kind))
    .flatMap((node): ShownRight[] => {
      const effect = taskEffect(definition, node)
      if ('reason' in effect) return []
      const { right, target, level, secretRefs } = effect
      return [
        { right, target, level },
        ...secretRefs.map((name) => ({ right: 'secret' as const, target: name, level }))
      ]
    })
}

const same = (a: ShownRight, b: ShownRight) => a.right === b.right && a.target === b.target && a.level === b.level

/** Ob jedes Recht des Plans gezeigt war, so wie es ist. */
export function agreed(plan: EffectPlan, shown: readonly ShownRight[]): boolean {
  return plan.permissions.every((right) =>
    shown.some((seen) => (seen.key === undefined ? same(seen, right) : seen.key === right.key))
  )
}

function rightText({ right, target, level }: ShownRight): string {
  const { agent, does } = texts()
  return right === 'agent' || right === 'prompt' ? agent[level] : does[right](target)
}

export const rightTexts = (rights: readonly ShownRight[]): string[] => [...new Set(rights.map(rightText))]
