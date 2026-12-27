/** „Warum?“ zum letzten Beschluss eines Minimap-Agenten: je Schritt des Astes, der entschied, eine Zeile. Rein. */
import type { AgentOverview, AgentStep } from '../../../shared/contract/minimap-agents'
import type { Messages } from '../../../shared/i18n'
import type { InboxProfileTexts } from './profiles'

type Words = InboxProfileTexts['minimapAgent']

const stepLine = (step: AgentStep, words: Words): string =>
  step.kind === 'fact'
    ? words.step(words.facts[step.predicate], words.holds[step.holds ? 'yes' : 'no'])
    : words.step(words.actions[step.action], words.outcomes[step.status])

export const whyLines = (why: AgentOverview['why'], words: Words): string[] =>
  why?.steps.map((step) => stepLine(step, words)) ?? []

/**
 * Der Status als Wort, beim Ausfall und beim Anhalten mit seinem Grund. Kann er hier nicht denken, steht statt „Wartet“
 * der Grund; „Abgemeldet“ sagt der Knopf im Profil.
 */
export function agentStatusText(
  { status, fault, halted, brainStop }: Pick<AgentOverview, 'status' | 'fault' | 'halted' | 'brainStop'>,
  words: Words,
  { faults, replies }: Messages['agentMessages']['shipped']
): string {
  if (status === 'halted' && halted) return words.step(words.status.halted, words.halts[halted])
  if (status === 'waiting' && brainStop && brainStop !== 'signed-out') return replies.unavailable(brainStop)
  return fault ? words.step(words.status[status], faults[fault]) : words.status[status]
}
