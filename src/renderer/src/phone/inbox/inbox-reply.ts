/** Wohin der Text unter einer Unterhaltung geht: als Antwort auf eine offene Frage oder als Nachricht an einen Agenten. */
import type { InboxContact, InboxMove } from '../../../../shared/inbox-view'
import type { RemoteInboxChat } from '../../../../shared/remote/inbox'

type Message = RemoteInboxChat['messages'][number]
type OpenQuestion = Message & { asks: NonNullable<Message['asks']> }

/** Die Frage, die als Nächstes zu beantworten ist: die älteste offene. */
export const openQuestion = ({ messages }: Pick<RemoteInboxChat, 'messages'>): OpenQuestion | undefined =>
  messages.find((message): message is OpenQuestion => !!message.asks)

/** An wen eine Nachricht zuerst geht: an den, der zuletzt schrieb, sonst an einen aus der Unterhaltung. */
export function recipientOf({ messages, row, contacts }: RemoteInboxChat): InboxContact | undefined {
  if (row.lead) return contacts.find((c) => c.address === row.lead)
  const names = [...messages.flatMap(({ from }) => (from ? [from] : [])).toReversed(), ...row.agents]
  for (const name of names) {
    const contact = contacts.find((one) => one.name === name)
    if (contact) return contact
  }
  return contacts[0]
}

/** Die Antwort auf `question`; eine Entscheidung braucht eine der Möglichkeiten, sonst reicht ein Text. */
export function answerMove(
  chat: string,
  question: OpenQuestion,
  option: number | undefined,
  text: string
): InboxMove | undefined {
  const note = text.trim()
  if (option === undefined && (question.asks.decision || !note)) return undefined
  return { kind: 'answer', chat, message: question.id, option, note }
}

/** Eine direkte Anrede gilt für genau eine Nachricht. Bei Namensgleichheit ist die Adresse eindeutig. */
export function addressed(text: string, contacts: InboxContact[]) {
  const line = text.trimStart()
  if (!line.startsWith('@')) return undefined
  const matches = contacts.flatMap((contact) => {
    const name = [contact.address, contact.name].find((value) => {
      const prefix = line.slice(1, value.length + 1)
      return prefix.toLowerCase() === value.toLowerCase() && /^[\s,:]/u.test(line.slice(value.length + 1))
    })
    return name ? [{ contact, body: line.slice(name.length + 1).replace(/^[,:]?\s*/u, '') }] : []
  })
  return matches.length === 1 ? matches[0] : null
}
