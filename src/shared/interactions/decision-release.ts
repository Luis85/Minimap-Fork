/**
 * Wann eine Entscheidung einen wartenden Workflow-Zweig freigibt (agent-driven-interactions/22, Q47,
 * auswahlseiten.md: „Ablehnung, Ablauf und fehlende Zustellung sind keine Zustimmung“). Reine Funktion über den
 * gespeicherten Stand; die Uhr kommt als `now`.
 *
 * Frei gibt nur das jüngste Ergebnis (`answer` oder `correction` mit Antwort) auf der gezeigten Fassung, dessen Feld
 * `field` eine der Optionen aus `values` trägt. Eigener Text, auch als Korrektur, und eine ausstehende Antwort lassen
 * den Zweig warten. Eine andere Option, Ablehnung, Ablauf und Schließen lehnen ab, auch nach einer früheren Freigabe:
 * Der Zweig rückt erst vor, wenn der Workflow die Freigabe gesehen und im Journal festgehalten hat.
 * Eine Übergabe (Ticket 21) ändert nur den Besitzer, kein Ergebnis.
 */
import type { InteractionEventId } from './ids'
import { finalReason, type Interaction } from './interaction'
import type { InteractionEvent } from './events'

/** Was ein Workflow als Freigabe gelten lässt: die Optionen eines Antwortfelds, optional nur für eine Fassung. */
export interface DecisionRelease {
  field: string
  values: readonly string[]
  version?: number
}

export type DecisionVerdict =
  | { kind: 'released'; eventId: InteractionEventId; version: number }
  | { kind: 'refused'; cause: 'declined' | 'expired' | 'closed' | 'other_choice' | 'not_decision' }
  | { kind: 'open'; cause: 'missing' | 'pending' | 'custom_answer' | 'other_version' }

const RESULTS: readonly InteractionEvent['kind'][] = ['answer', 'custom_answer', 'correction']

/** Die Nutzlast des jüngsten Ergebnisses; `undefined` bei eigenem Text. */
function answerOf(event: InteractionEvent): Readonly<Record<string, unknown>> | undefined {
  if (event.kind === 'answer') return event.payload
  if (event.kind === 'correction' && 'answer' in event.payload) return event.payload.answer
  return undefined
}

export function decisionVerdict(
  interaction: Interaction | undefined,
  release: DecisionRelease,
  now: number
): DecisionVerdict {
  if (!interaction) return { kind: 'open', cause: 'missing' }
  if (interaction.purpose !== 'decision') return { kind: 'refused', cause: 'not_decision' }
  if (interaction.state === 'declined') return { kind: 'refused', cause: 'declined' }
  const final = finalReason(interaction, now)
  if (final) return { kind: 'refused', cause: final.reason }
  if (release.version !== undefined && release.version !== interaction.version)
    return { kind: 'open', cause: 'other_version' }
  const result = interaction.events.findLast((event) => RESULTS.includes(event.kind))
  if (!result || result.version !== interaction.version) return { kind: 'open', cause: 'pending' }
  const payload = answerOf(result)
  if (!payload) return { kind: 'open', cause: 'custom_answer' }
  const value = payload[release.field]
  if (typeof value !== 'string' || !release.values.includes(value)) return { kind: 'refused', cause: 'other_choice' }
  return { kind: 'released', eventId: result.eventId, version: result.version }
}
