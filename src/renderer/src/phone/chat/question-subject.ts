/** Womit die Karte einer Agentenfrage überschrieben ist (remote-control/431): ihr Text, ihr Titel, sonst der Name ihrer Art. */
import type { Messages } from '../../../../shared/i18n'
import type { RemoteQuestion } from '../../../../shared/remote/question'

type Named = Pick<RemoteQuestion, 'text' | 'title' | 'kind'>

/** Ob der Agent selbst sagt, worum es geht; manche Arten haben weder Titel noch Text. */
export const isNamed = ({ text, title }: Named): boolean => !!(text?.trim() || title.trim())

export function subjectOf(question: Named, messages: Messages): string {
  if (isNamed(question)) return question.text?.trim() || question.title
  const kinds: Readonly<Record<string, string>> = messages.interactions.block
  return kinds[question.kind] ?? messages.interactions.questionName(undefined, undefined)
}
