/** Womit die Karte einer Agentenfrage überschrieben ist (remote-control/431): ihr Text, ihr Titel, sonst der Name ihrer Art. */
import type { Messages } from '../../../../shared/i18n'
import type { RemoteQuestion } from '../../../../shared/remote/question'
import { useMessages } from '../../composables/use-i18n'
import { useRemoteText } from './use-remote-text'

type Named = Pick<RemoteQuestion, 'text' | 'title' | 'kind'>

/** Die Namen der Arten gehören der Erweiterung der Fragen; ist sie entfernt, fehlen sie im Katalog. */
interface KindNames {
  interactions?: { block: Readonly<Record<string, string>> }
}

/** Ob der Agent selbst sagt, worum es geht; manche Arten haben weder Titel noch Text. */
export const isNamed = ({ text, title }: Named): boolean => !!(text?.trim() || title.trim())

export function useQuestionSubject(): (question: Named) => string {
  const t = useRemoteText()
  const messages = useMessages()
  const kindOf = ({ interactions }: Messages & KindNames, kind: string): string | undefined => interactions?.block[kind]
  return (question) =>
    isNamed(question)
      ? question.text?.trim() || question.title
      : (kindOf(messages.value, question.kind) ?? t.value.question)
}
