/**
 * Entscheidungen für Workflows (agent-driven-interactions/22, Q47): Die Interaktionsseiten beantworten dem
 * Workflow, ob eine benannte Entscheidung seinen Zweig freigibt. Nur lesen, nur die eigene Umgebung, und
 * für den Rahmen merken, auf welche neue Antwort ein Lauf wartet; was als
 * Freigabe gilt, entscheidet `decisionVerdict`.
 */
import type { AbsolutePath } from '../../shared/brands'
import { decisionVerdict } from '../../shared/interactions/decision-release'
import { isDue, type Interaction } from '../../shared/interactions/interaction'
import type { AwaitedAnswers } from './awaited-answers'
import type { WorkflowDecisions } from '../ports/workflow-decisions'

interface DecisionParts {
  /** Die Interaktionen einer Umgebung, mit dem Ablauf (`interactionsOf` des Controllers). */
  interactionsOf(environmentId: string): readonly Interaction[]
  /** Wann eine Antwort gespeichert wurde (`answeredAt` des Controllers). */
  answeredAt?(interaction: Interaction, eventId: string): number | undefined
  /** Kennt der lesbare Speicher die Interaktion nicht (`isGone` des Controllers)? */
  isGone?(environmentId: string, interactionId: string): boolean
  /** Merkt, auf welche neuen Antworten Läufe warten, für den Rahmen. */
  awaited: Pick<AwaitedAnswers, 'report'>
  now?: () => number
}

export function createWorkflowDecisions(parts: DecisionParts): WorkflowDecisions {
  const now = parts.now ?? Date.now
  /** Verfallene Antworten: Ginge die Uhr danach zurück, gälten sie sonst wieder. Bis zum Neustart der App. */
  const lapsed = new Set<string>()
  function isPast(interaction: Interaction, eventId: string, time: number): boolean {
    const key = `${interaction.id}\n${eventId}`
    if (isDue(interaction, time)) lapsed.add(key)
    return lapsed.has(key)
  }
  return {
    verdict: async (environment: AbsolutePath, interactionId, release) => {
      const found = parts
        .interactionsOf(environment)
        .find((item) => item.id === interactionId && item.owner.environmentId === environment)
      const time = now()
      const verdict = decisionVerdict(found, release, time)
      if (!found) return parts.isGone?.(environment, interactionId) ? { kind: 'open', cause: 'gone' } : verdict
      if (verdict.kind !== 'released') return verdict
      const at = parts.answeredAt?.(found, verdict.eventId)
      return {
        ...verdict,
        ...(at !== undefined && { at }),
        ...(isPast(found, verdict.eventId, time) && { expired: true })
      }
    },
    awaited: (environment, answers, by) => parts.awaited.report(environment, answers, by)
  }
}
