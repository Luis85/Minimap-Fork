/**
 * Die Wörter des App-Rahmens der Interaktionsseiten (agent-driven-interactions/04):
 * der Status einer Frage und warum eine Aktion nicht ankam.
 */
import type { InteractionRefusalReason } from '../../../shared/contract/interactions'
import type { Failure } from '../../../shared/failure'
import type { FrameItem } from '../../../shared/interactions/frame'
import type { InteractionMessages } from '../../../shared/i18n/de/interactions'

/**
 * Warum eine Aktion nicht ankam: ein Grund aus dem Vertrag, oder der Fehler mit seiner
 * Art, wenn die Anfrage selbst scheiterte (`readableFailure`; ohne Art mit dem allgemeinen Satz).
 */
export type SendProblem = InteractionRefusalReason | Failure

/** Das Statuswort einer Frage: die Zustellung einer gesendeten Antwort, sonst (und immer bei Ablauf) der Zustand. */
export const statusWordOf = (item: FrameItem, words: InteractionMessages): string =>
  item.sent && item.state !== 'expired' ? words.delivery[item.sent.delivery] : words.state[item.state]

/** Das Wort zu einem gescheiterten Versand; Gründe ohne eigenes Wort heißen nur „Nicht gesendet“. */
export function problemWordOf(problem: SendProblem, words: InteractionMessages): string {
  if (typeof problem !== 'string') return words.notSentBecause(problem.message)
  const reasons: Partial<Record<InteractionRefusalReason, string>> = {
    expired: words.state.expired,
    conflict: words.outdated,
    unauthorized: words.elsewhere
  }
  const reason = reasons[problem]
  return reason ? words.notSentBecause(reason) : words.notSent
}
