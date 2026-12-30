import type { InboxContact } from '../../../../shared/inbox-view'
import type { RemoteInboxList, RemoteInboxRow } from '../../../../shared/remote/inbox'
export type ChatProject = RemoteInboxList['projects'][number]
export type AgentFilter = 'all' | 'unread' | 'questions'

export function recentChats(rows: RemoteInboxRow[], address: string) {
  return rows
    .filter((r) => r.members?.includes(address))
    .sort((a, b) => a.quietMs - b.quietMs || a.id.localeCompare(b.id))
}

function previewOf(rows: RemoteInboxRow[]) {
  const open = rows.filter((r) => r.prompt).sort((a, b) => (b.askedAt ?? 0) - (a.askedAt ?? 0))
  return open[0] ?? rows[0]
}

export function agentList(
  contacts: InboxContact[],
  rows: RemoteInboxRow[],
  filter: AgentFilter,
  seen: Map<string, string>
) {
  return contacts
    .flatMap((contact) => {
      const active = recentChats(rows, contact.address).filter((r) => !r.archived)
      const unread = active.filter((r) => r.latest && seen.get(r.id) !== r.latest).length
      const preview = previewOf(active)
      if ((filter === 'questions' && !preview?.prompt) || (filter === 'unread' && !unread)) return []
      return [{ contact, preview, unread, age: active[0]?.quietMs ?? Infinity }]
    })
    .sort((a, b) => a.age - b.age || a.contact.name.localeCompare(b.contact.name))
}
