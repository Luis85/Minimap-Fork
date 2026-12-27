/** Kontingent, Verbrauch und Umgebung eines Chats lesen (remote-control/221). */
import { remoteItems } from '../../../../shared/remote'
import { remoteAbout, type RemoteAbout } from '../../../../shared/remote/about'
import { read, type Send, type Unread } from './sessions'
import { patient } from './starts'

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
