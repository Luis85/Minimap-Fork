/**
 * „Noch einmal freigeben“ (workflow-board/94, E322): Eine Freigabe gilt nur für einen Lauf. Wartet ein weiterer auf eine
 * neue Antwort zu einer schon beantworteten Entscheidung, bestätigt der Mensch dieselbe Antwort im App-Rahmen noch einmal.
 * Daraus wird eine Korrektur mit Bezug auf die bisherige (`supersedes`, Q27); nichts wird zurückgenommen. Rein.
 */
import { latestResult } from './decision-release'
import type { EventOf, InteractionEvent } from './events'
import type { InteractionEventId } from './ids'
import { finalReason, type Interaction } from './interaction'
import { refuse, type Refusal } from './reasons'

/** Eine Antwort, die für einen wartenden Lauf nicht zählt: Er wartet auf die nächste zu derselben Entscheidung. */
export interface AwaitedAnswer {
  interactionId: string
  eventId: string
}

/** Wessen Läufe warten: Schritte eines Workflows oder Ticketläufe des Autopiloten (workflow-board/96). */
export type AwaitingRuns = 'workflow' | 'autopilot'

/** Was der Rahmen schickt: die gezeigte Fassung und die Antwort, die der Mensch noch einmal gibt. */
export interface ReleaseAgain {
  version: number
  eventId: InteractionEventId
  supersedes: InteractionEventId
}

type Correction = Pick<EventOf<'correction'>, 'eventId' | 'version' | 'kind' | 'supersedes' | 'payload'>

/**
 * Die geltende Antwort, wenn ein Lauf auf eine neue wartet; sonst `undefined`. Nach dem Ablaufdatum nimmt eine Frage keine
 * Antwort mehr an, auch keine Korrektur.
 */
export function answerToRepeat(
  interaction: Interaction,
  awaited: readonly AwaitedAnswer[],
  now: number
): InteractionEvent | undefined {
  if (interaction.state !== 'answered' || finalReason(interaction, now)) return undefined
  const result = latestResult(interaction)
  if (result?.version !== interaction.version) return undefined
  const waits = awaited.some(
    ({ interactionId, eventId }) => interactionId === interaction.id && eventId === result.eventId
  )
  return waits ? result : undefined
}

/** Dieselbe Antwort als Nutzlast einer Korrektur; eigener Text gibt nur einen Lauf des Autopiloten frei (Q94). */
function samePayload(result: InteractionEvent): Correction['payload'] | undefined {
  if (result.kind === 'answer') return { answer: result.payload }
  return result.kind === 'correction' || result.kind === 'custom_answer' ? result.payload : undefined
}

/** Dieselbe Bestätigung noch einmal (Doppelklick) ergibt die gespeicherte Übermittlung. */
function repeated(known: InteractionEvent, supersedes: string): { submission: Correction } | Refusal<'conflict'> {
  if (known.kind !== 'correction' || known.supersedes !== supersedes) return refuse('conflict', '/eventId')
  const { eventId, version, kind, payload } = known
  return { submission: { eventId, version, kind, payload, supersedes: known.supersedes } }
}

/**
 * Die Übermittlung für `submitResponse`; `expired` nach der Frist der Frage (E332), `conflict`, wenn kein Lauf mehr auf eine
 * neue Antwort nach dieser wartet.
 */
export function releaseAgainSubmission(
  interaction: Interaction,
  { version, eventId, supersedes }: ReleaseAgain,
  awaited: readonly AwaitedAnswer[],
  now: number
): { submission: Correction } | Refusal<'conflict' | 'expired'> {
  const known = interaction.events.find((event) => event.eventId === eventId)
  if (known) return repeated(known, supersedes)
  if (finalReason(interaction, now)?.reason === 'expired') return refuse('expired')
  const result = answerToRepeat(interaction, awaited, now)
  const payload = result && samePayload(result)
  if (!payload || result.eventId !== supersedes) return refuse('conflict', '/supersedes')
  return { submission: { eventId, version, kind: 'correction', supersedes, payload } }
}
