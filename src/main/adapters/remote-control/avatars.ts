/** Bilder der offenen Projekte für das Handy: Listen und Chats nennen nur den Hash, der Abruf prüft das Angebot erneut. */
import { createHash } from 'node:crypto'
import * as v from 'valibot'
import { avatarPrefix } from '../../../shared/agent-profiles/avatar'
import { avatarBatch, avatarHash, inboxPeople, teamPeople } from '../../../shared/remote/avatars'
import type { RemoteAgentAnswer, RemoteAgentProject } from '../../../shared/remote/agents'
import type { RemoteInboxAnswer, RemoteInboxList } from '../../../shared/remote/inbox'
import type { RemoteChat } from '../../ports/remote-control'

type Person = { avatar?: string | undefined }
const hash = (image: string) => createHash('sha256').update(image).digest('hex')

/** Die Quelle behält das Foto, auch bei einer zwischengespeicherten Liste. */
function abbreviated<T extends Person>(person: T): T {
  return person.avatar?.startsWith(avatarPrefix) ? { ...person, avatar: hash(person.avatar) } : person
}

export function shortInbox(list: RemoteInboxList): RemoteInboxList {
  const projects = list.projects.map(({ contacts, resting, ...project }) => ({
    ...project,
    ...(contacts && { contacts: contacts.map(abbreviated) }),
    ...(resting && { resting: resting.map(abbreviated) })
  }))
  return { ...list, projects }
}
export function shortTeams(projects: RemoteAgentProject[]): RemoteAgentProject[] {
  return projects.map(({ team, ...project }) =>
    team ? { ...project, team: { ...team, agents: team.agents.map(abbreviated) } } : project
  )
}
export function shortChat(chat?: RemoteInboxAnswer) {
  return chat && 'contacts' in chat ? { ...chat, contacts: chat.contacts.map(abbreviated) } : chat
}
export function shortAgent(agent?: RemoteAgentAnswer) {
  return agent && 'fields' in agent ? { ...agent, fields: abbreviated(agent.fields) } : agent
}

/** Nur Bilder aus der heute noch sichtbaren Liste dieses Angebots, kein eigener Bildspeicher am Rechner. */
export function avatarRequest(rest: string, chat: RemoteChat) {
  const [source, names, extra] = rest.split('/')
  if ((source !== 'inbox' && source !== 'agents') || !names || extra !== undefined) return
  const keys = names.split(',')
  if (keys.length > avatarBatch || !keys.every((key) => v.is(avatarHash, key))) return
  const wanted = new Set(keys)
  async function read() {
    const people = source === 'inbox' ? inboxPeople(await chat.inbox.list()) : teamPeople(await chat.agents.list())
    const photos: Record<string, string> = {}
    for (const { avatar } of people) {
      if (!avatar?.startsWith(avatarPrefix)) continue
      const key = hash(avatar)
      if (wanted.has(key)) photos[key] = avatar
    }
    return photos
  }
  return { offer: chat[source], read }
}
