/** „Warum?“ zum letzten Beschluss eines Minimap-Agenten: je Schritt des Astes, der entschied, eine Zeile. Rein. */
import type { AgentOverview, AgentStep } from '../../../shared/contract/minimap-agents'
import type { InboxProfileTexts } from './profiles'

type Words = InboxProfileTexts['minimapAgent']

const stepLine = (step: AgentStep, words: Words): string =>
  step.kind === 'fact'
    ? words.step(words.facts[step.predicate], words.holds[step.holds ? 'yes' : 'no'])
    : words.step(words.actions[step.action], words.outcomes[step.status])

export const whyLines = (why: AgentOverview['why'], words: Words): string[] =>
  why?.steps.map((step) => stepLine(step, words)) ?? []

/** Der Status als Wort, beim Ausfall mit seinem Grund. */
export function agentStatusText(
  { status, fault }: Pick<AgentOverview, 'status' | 'fault'>,
  words: Words,
  faults: Readonly<Record<NonNullable<AgentOverview['fault']>, string>>
): string {
  return fault ? words.step(words.status[status], faults[fault]) : words.status[status]
}
