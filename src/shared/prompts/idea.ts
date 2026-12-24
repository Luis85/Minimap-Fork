/**
 * Die erste Nachricht einer Idee vom Handy (remote-control/20): oben die Worte des Nutzers, darunter der Ablauf, den
 * Minimap mitbringt. Er kommt ohne Skills des Projekts aus.
 */
import { fillPlaceholders, type PromptTextOf } from './text-of'

export const composeIdea = (idea: string, area: string, text: PromptTextOf): string =>
  `${idea.trim()}\n\n${fillPlaceholders(text('idea.frame'), { area })}`

/** Nur die Worte des Nutzers aus einer Nachricht von `composeIdea`; jeder andere Text bleibt, wie er ist. */
export function ideaTask(message: string, text: PromptTextOf): string {
  const opening = text('idea.frame').split('{{', 1)[0]!
  const at = opening.trim() ? message.indexOf(`\n\n${opening}`) : -1
  return at < 0 ? message : message.slice(0, at)
}
