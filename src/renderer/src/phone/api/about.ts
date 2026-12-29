/** Kontingent, Verbrauch, Umgebung und Verknüpfungen eines Chats lesen (remote-control/221, 238). */
import { remoteItems } from '../../../../shared/remote'
import {
  linkedPath,
  remoteAbout,
  remoteLinked,
  type RemoteAbout,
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
