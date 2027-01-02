/** Kontingent, Verbrauch, Umgebung und Verknüpfungen eines Chats lesen (remote-control/221, 238). */
import { remoteItems } from '../../../../shared/remote'
import {
  agentLinksPath,
  linkedPath,
  remoteAbout,
  remoteAgentLinks,
  remoteLinked,
  type RemoteAbout,
  type RemoteAgentLinks,
  type RemoteLinked
} from '../../../../shared/remote/about'
import type { LinkRef } from '../../../../shared/sessions/chat-links'
import { read, type Send, type Unread } from './sessions'
import { patient } from './outcome'

/** `atOnce`: was der Rechner schon weiß, statt auf das Kontingent zu warten. */
export async function readAbout(
  send: Send,
  id: string,
  atOnce: boolean,
  left?: AbortSignal
): Promise<RemoteAbout | Unread> {
  const path = (atOnce ? remoteItems.aboutAtOnce : remoteItems.about) + id
  return read(remoteAbout, await patient(() => send(path, undefined, left)))
}

/** Der Text dessen, was der Chat verknüpft hat. */
export async function readLinked(
  send: Send,
  session: string,
  link: LinkRef,
  left: AbortSignal
): Promise<RemoteLinked | Unread> {
  return read(remoteLinked, await patient(() => send(linkedPath(session, link), undefined, left)))
}

/** Die Ziele der Sessions eines Agenten in einem Projekt; ein älterer Rechner kennt den Weg nicht. */
export const readAgentLinks = async (
  send: Send,
  project: string,
  address: string,
  left: AbortSignal
): Promise<RemoteAgentLinks | Unread> =>
  read(remoteAgentLinks, await patient(() => send(agentLinksPath(project, address), undefined, left)))
