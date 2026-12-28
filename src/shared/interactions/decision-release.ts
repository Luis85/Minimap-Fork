/**
 * Wann eine Entscheidung einen wartenden Workflow-Zweig freigibt (agent-driven-interactions/22, Q47,
 * auswahlseiten.md: „Ablehnung, Ablauf und fehlende Zustellung sind keine Zustimmung“). Reine Funktion über den
 * gespeicherten Stand; die Uhr kommt als `now`.
 *
 * Frei gibt nur das jüngste Ergebnis (`answer` oder `correction` mit Antwort) auf der gezeigten Fassung, dessen Feld
 * `field` eine der Optionen aus `values` trägt. Eigener Text, auch als Korrektur, und eine ausstehende Antwort lassen
 * den Zweig warten. Eine andere Option, Ablehnung, Ablauf und Schließen lehnen ab, auch nach einer früheren Freigabe:
 * Der Zweig rückt erst vor, wenn der Workflow die Freigabe gesehen und im Journal festgehalten hat. Eine beantwortete
 * Frage läuft nicht ab.
 * Hat die Frage dann keine Freigabe, kommt auch keine mehr: Was noch auf eine wartet, ist abgelehnt (E332). Hat sie eine,
 * gilt sie nur noch für den Lauf, der sie bis dahin genutzt hat (`isLapsed`, E334) oder schon wartete, als sie kam
 * (`cameWhileWaiting`, E357); das prüft, wer den Lauf kennt.
 * Eine Übergabe (Ticket 21) ändert nur den Besitzer, kein Ergebnis.
 */
import type { InteractionEventId } from './ids'
import { isDue, isOpen, type Interaction } from './interaction'
import type { InteractionEvent } from './events'

/**
 * Was als Freigabe gilt: die Optionen eines Antwortfelds (Workflow), optional nur für eine Fassung, oder jede
 * gesendete Antwort der gezeigten Fassung, auch eigener Text (`anyAnswer`, die blockierende Frage eines
 * Autopilot-Laufs, Q94). Eine Ablehnung, ein Ablauf und das Schließen geben auch dann nicht frei.
 */
export type DecisionRelease =
  | { field: string; values: readonly string[]; version?: number }
  | { anyAnswer: true; version?: number }

/**
 * `missing`: gerade nicht zu finden, auch wenn der Speicher nicht zu lesen ist. `gone`: Der lesbare Speicher kennt sie nicht
 * (mehr); das sagt nur der Port.
 */
export type DecisionVerdict =
  | {
      kind: 'released'
      eventId: InteractionEventId
      version: number
      /** Wann die Antwort gespeichert wurde, in ms; fehlt, wenn der Port es nicht weiß. */
      at?: number
      /**
       * Die Frist der Frage ist um: Eine neuere Antwort kommt nicht mehr (E332), und diese gilt nur noch für den Lauf, der
       * sie schon genutzt hat (E334) oder auf sie wartete, als sie kam (E357). Sagt nur der Port für wartende Läufe.
       */
      expired?: true
    }
  | { kind: 'refused'; cause: 'declined' | 'expired' | 'closed' | 'other_choice' | 'not_decision' }
  | { kind: 'open'; cause: 'missing' | 'gone' | 'pending' | 'custom_answer' | 'other_version' | 'spent' }

const RESULTS: readonly InteractionEvent['kind'][] = ['answer', 'custom_answer', 'correction']

/** Die Nutzlast des jüngsten Ergebnisses; `undefined` bei eigenem Text. */
function answerOf(event: InteractionEvent): Readonly<Record<string, unknown>> | undefined {
  if (event.kind === 'answer') return event.payload
  if (event.kind === 'correction' && 'answer' in event.payload) return event.payload.answer
  return undefined
}

/** Das jüngste Ergebnis der Frage, gleich zu welcher Fassung. */
export const latestResult = (interaction: Interaction): InteractionEvent | undefined =>
  interaction.events.findLast((event) => RESULTS.includes(event.kind))

type Refused = Extract<DecisionVerdict, { kind: 'refused' }>['cause']

/** Warum die Frage keine Freigabe mehr geben kann; `undefined`, solange sie es kann. */
function endedCause(interaction: Interaction, now: number): Refused | undefined {
  if (interaction.purpose !== 'decision') return 'not_decision'
  if (interaction.state === 'declined' || interaction.state === 'closed') return interaction.state
  // Eine beantwortete Frage läuft nicht mehr ab (`isOpen`): Wer ihre Freigabe genutzt hat, behält sie.
  const due = interaction.state === 'expired' || (isOpen(interaction.state) && isDue(interaction, now))
  return due ? 'expired' : undefined
}

export function decisionVerdict(
  interaction: Interaction | undefined,
  release: DecisionRelease,
  now: number
): DecisionVerdict {
  if (!interaction) return { kind: 'open', cause: 'missing' }
  const verdict = verdictOf(interaction, release, now)
  // Nach der Frist nimmt auch eine beantwortete Frage nichts mehr an (`submitResponse`): Warten hätte kein Ende.
  return verdict.kind === 'open' && isDue(interaction, now) ? { kind: 'refused', cause: 'expired' } : verdict
}

function verdictOf(interaction: Interaction, release: DecisionRelease, now: number): DecisionVerdict {
  const ended = endedCause(interaction, now)
  if (ended) return { kind: 'refused', cause: ended }
  if (release.version !== undefined && release.version !== interaction.version)
    return { kind: 'open', cause: 'other_version' }
  const result = latestResult(interaction)
  if (!result || result.version !== interaction.version) return { kind: 'open', cause: 'pending' }
  if ('anyAnswer' in release) return { kind: 'released', eventId: result.eventId, version: result.version }
  const payload = answerOf(result)
  if (!payload) return { kind: 'open', cause: 'custom_answer' }
  const value = payload[release.field]
  if (typeof value !== 'string' || !release.values.includes(value)) return { kind: 'refused', cause: 'other_choice' }
  return { kind: 'released', eventId: result.eventId, version: result.version }
}

/**
 * Ist die Frist um und die Frage nicht durch den Menschen abgelehnt? Dann ist ein Lauf abgelehnt, der noch keine Freigabe
 * genutzt hat, auch wenn eine von vor der Frist da ist, außer sie kam, als er schon wartete (`cameWhileWaiting`); was er
 * genutzt hat, bleibt gültig (E332, E334, E357).
 */
export const isLapsed = (verdict: DecisionVerdict): boolean =>
  verdict.kind === 'released' ? verdict.expired === true : verdict.cause === 'expired'

/**
 * Kam diese Antwort, als der Lauf schon seit `since` auf sie wartete? Dann gilt sie für ihn auch nach der Frist, etwa weil
 * seine Session erst dann frei wird (E357). Im Zweifel nein: ohne eine der beiden Zeiten, in derselben Millisekunde oder wenn sie für ihn verbraucht ist.
 */
export const cameWhileWaiting = (
  { eventId, at }: Extract<DecisionVerdict, { kind: 'released' }>,
  since: number | undefined,
  spent: readonly string[]
): boolean => since !== undefined && at !== undefined && since < at && !spent.includes(eventId)

/**
 * Eine Freigabe gilt je Lauf einmal: Ein Ergebnis, das schon galt, als das Warten begann, oder das ein früherer
 * Durchlauf verbraucht hat (`spent`), lässt den Lauf weiter warten, bis eine neue Antwort oder Korrektur kommt.
 */
export function unspent(verdict: DecisionVerdict, spent: readonly string[]): DecisionVerdict {
  return verdict.kind === 'released' && spent.includes(verdict.eventId) ? { kind: 'open', cause: 'spent' } : verdict
}
