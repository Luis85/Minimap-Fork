/** Was ein Autopilot ohne Rückfrage darf, in Worten (workflows/76): eine Zeile je Recht, gleiche nur einmal. */
import type { CalledWorkflow } from '../../../../shared/contract/workflow-runs'
import { sameJson } from '../../../../shared/interactions/canonical-json'
import { taskEffect, type EffectPlan } from '../../../../shared/workflows/effects'
import type { WorkflowDefinition } from '../../../../shared/workflows/model'
import { promptAgent } from '../../../../shared/workflows/prompt-agent'
import { providerName } from '../../sessions/session-identity'
import { texts } from './texts'

type Permission = EffectPlan['permissions'][number]
/**
 * Ein gezeigtes Recht. `key` hat es erst, wenn Minimap den Plan der veröffentlichten Fassung kennt; `workflow` nennt den
 * aufgerufenen Workflow, der es braucht.
 */
export type ShownRight = Pick<Permission, 'right' | 'target' | 'level' | 'provider'> & {
  readonly key?: string
  readonly workflow?: string
}
/** Was Minimap vor einem Start nennt: der eigene Plan und die Workflows, die er aufruft (workflows/64). */
interface LivePlan {
  readonly plan: EffectPlan
  readonly calls?: readonly CalledWorkflow[] | undefined
}

/** Alle Rechte eines Starts, auch die der aufgerufenen Workflows. */
export const liveRights = ({ plan, calls = [] }: LivePlan): ShownRight[] => [
  ...plan.permissions,
  ...calls.flatMap(({ plan: called, definition }) =>
    called.permissions.map((right) => ({ ...right, workflow: definition.name }))
  )
]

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
      const provider = right === 'prompt' && target === 'new' ? promptAgent(definition, node)?.provider : undefined
      return [
        { right, target, level, provider },
        ...secretRefs.map((name) => ({ right: 'secret' as const, target: name, level }))
      ]
    })
}

const seenAs = ({ right, target, level, provider, workflow }: ShownRight) => ({
  right,
  target,
  level,
  provider: provider ?? null,
  workflow: workflow ?? null
})
const same = (a: ShownRight, b: ShownRight) => sameJson(seenAs(a), seenAs(b))

/** Ob jedes Recht des Starts gezeigt war, so wie es ist. */
export function agreed(live: LivePlan, shown: readonly ShownRight[]): boolean {
  return liveRights(live).every((right) =>
    shown.some((seen) =>
      seen.key === undefined ? same(seen, right) : seen.key === right.key && seen.workflow === right.workflow
    )
  )
}

type ProviderWords = Parameters<typeof providerName>[1] & Readonly<Record<'terminal' | 'native', string>>

function rightText({ right, target, level, provider, workflow }: ShownRight, words: ProviderWords): string {
  const { agent, does } = texts()
  const what = right === 'agent' || right === 'prompt' ? agent[level] : does[right](target)
  const by = provider ? [providerName(provider.instanceId, words), words[provider.kind]] : []
  return [...(workflow ? [workflow] : []), what, ...by].join(' · ')
}

export const rightTexts = (rights: readonly ShownRight[], words: ProviderWords): string[] => [
  ...new Set(rights.map((right) => rightText(right, words)))
]
