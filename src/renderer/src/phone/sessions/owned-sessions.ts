import type { RemoteInboxRow } from '../../../../shared/remote/inbox'
import { contactLabel, type ChatProject } from '../inbox/agent-chats'
import { agentKey, type ChatGroup, type ChatOrder } from './session-groups'

/** Eine Session gehört nur der Leitung. Die Reihenfolge der Mitlesenden spielt keine Rolle. */
export function ownedSessions(project: ChatProject | undefined, rows: RemoteInboxRow[], sort: ChatOrder['sort']) {
  if (!project) return []
  const contacts = project.contacts ?? []
  const groups = new Map<string | undefined, RemoteInboxRow[]>()
  for (const row of rows) {
    const group = groups.get(row.lead)
    if (group) group.push(row)
    else groups.set(row.lead, [row])
  }
  return Array.from(groups, ([address, items]) => {
    const contact = contacts.find((c) => c.address === address)
    const name = contact ? contactLabel(contact, contacts) : address
    if (sort === 'title') items.sort((a, b) => a.title.localeCompare(b.title))
    if (sort === 'active') items.sort((a, b) => a.quietMs - b.quietMs)
    if (sort === 'oldest') items.sort((a, b) => b.quietMs - a.quietMs)
    return { address, name, items }
  }).sort((a, b) => (a.name && b.name ? a.name.localeCompare(b.name) : Number(!a.name) - Number(!b.name)))
}

/** Ein Abschnitt je Agent: die Gespräche, die er leitet, und die Sessions, die jemand an ihn hängte. */
export interface AgentSection {
  key: string
  /** Fehlt: Sie gehören zu keinem. */
  name: string | undefined
  items: RemoteInboxRow[]
  group: ChatGroup | undefined
}
export function agentSections(
  project: ChatProject | undefined,
  owned: ReturnType<typeof ownedSessions>,
  groups: readonly ChatGroup[]
): AgentSection[] {
  const contacts = project?.contacts ?? []
  const sections = new Map<string, AgentSection>()
  for (const { address, name, items } of owned) {
    const key = agentKey(project?.id, address)
    sections.set(key, { key, name, items, group: undefined })
  }
  for (const group of groups) {
    const agent = group.by === 'agent' ? group.agent : undefined
    const before = sections.get(group.key)
    const name = before?.name ?? (agent && contactLabel(agent, contacts))
    sections.set(group.key, { key: group.key, name, items: before?.items ?? [], group })
  }
  return [...sections.values()].sort((a, b) =>
    a.name && b.name ? a.name.localeCompare(b.name) : Number(!a.name) - Number(!b.name)
  )
}
