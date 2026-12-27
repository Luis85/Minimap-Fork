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

/** Bei einem fehlerhaften Projektprofil erklärt der Grund, warum der Agent ruht. */
export function projectState(agent: AgentOverview, { project, status }: Words) {
  if (agent.project === 'duplicate' || agent.project === 'profile-invalid')
    return { state: agent.project, statusText: project[agent.project] }
  return { state: agent.status, statusText: status[agent.status] }
}

export function profileForm({ project }: AgentOverview, words: Words) {
  if (project === 'file' || project === 'folder') return words.project[project]
  return undefined
}
