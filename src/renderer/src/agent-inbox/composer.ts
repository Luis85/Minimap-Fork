import type { AgentProfile } from '../../../shared/agent-profiles/model'
import type { InboxThread } from './threads'
import { profileOf } from './threads'

export function activeRecipients(thread: InboxThread, profiles: readonly AgentProfile[]): string[] {
  return thread.participants.filter((id) => {
    const profile = profileOf(id, profiles)
    return profile !== undefined && (profile.provider === 'mailbox' || profile.activation !== 'disabled')
  })
}

export function initialRecipients(thread: InboxThread, available: string[]) {
  const last = thread.messages.findLast(
    (message) => message.to.includes('human:owner') && available.includes(message.from)
  )
  if (last) return [last.from]
  return available.length === 1 ? [...available] : []
}

/**
 * Der Text nach der Wahl eines Empfängers: Kam die Wahl über ein getipptes „@“ an der Stelle `at`,
 * ersetzt `@name ` dieses Zeichen, und `caret` steht dahinter; sonst bleibt der Text, wie er ist.
 */
export function insertMention(text: string, at: number | undefined, id: string): { body: string; caret?: number } {
  if (at === undefined) return { body: text }
  const inserted = '@' + id.slice(id.indexOf(':') + 1) + ' '
  return { body: text.slice(0, at) + inserted + text.slice(at + 1), caret: at + inserted.length }
}
