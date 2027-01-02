/** Listen sofort zeigen. Erst die reaktiven Kontakte erhalten ihre Bilder, sobald der Rechner sie liefert. */
import { reactive } from 'vue'
import { inboxPeople, teamPeople } from '../../../../shared/remote/avatars'
import { listAgents as fetchAgents } from '../api/agents'
import { listInbox as fetchInbox, readInboxChat as fetchChat } from '../api/inbox'
import { avatarsFor } from '../api/avatars'
import type { Send } from '../api/sessions'

export async function listAgents(send: Send) {
  const fill = avatarsFor(send, 'agents')
  const list = await fetchAgents(send)
  if (!Array.isArray(list)) return list
  const projects = reactive(list)
  void fill(teamPeople(projects))
  return projects
}

export async function listInbox(send: Send, search?: Parameters<typeof fetchInbox>[1]) {
  const fill = avatarsFor(send, 'inbox')
  const list = await fetchInbox(send, search)
  if ('projects' in list) {
    list.projects = reactive(list.projects)
    void fill(inboxPeople(list))
  }
  return list
}

export async function readInboxChat(send: Send, id: string, left: AbortSignal) {
  const fill = avatarsFor(send, 'inbox')
  const chat = await fetchChat(send, id, left)
  if ('contacts' in chat) {
    chat.contacts = reactive(chat.contacts)
    void fill(chat.contacts)
  }
  return chat
}
