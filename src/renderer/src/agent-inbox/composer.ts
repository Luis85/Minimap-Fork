import type { AgentProfile } from '../../../shared/agent-inbox/model'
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
