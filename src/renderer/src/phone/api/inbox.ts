/** Die Inbox lesen und darin antworten, schreiben und Aufträge steuern (remote-control/80). */
import * as v from 'valibot'
import { remoteItems, remotePaths } from '../../../../shared/remote'
import {
  inboxSearchPath,
  remoteInboxAnswer,
  remoteInboxDone,
  remoteInboxList,
  type RemoteInboxAnswer,
  type RemoteInboxDone,
  type RemoteInboxList,
  type RemoteInboxOrder
} from '../../../../shared/remote/inbox'
import { inboxPeople } from '../../../../shared/remote/avatars'
import { fillAvatars } from './avatars'
import { patient, settled } from './outcome'
import { read, type Send, type Unread } from './sessions'

export async function listInbox(
  send: Send,
  search?: { project: string; term: string }
): Promise<RemoteInboxList | Unread> {
  const list = read(
    remoteInboxList,
    await patient(() =>
      send(
        search
          ? inboxSearchPath + search.project + '/' + encodeURIComponent(search.term.replace(/\p{Surrogate}/gu, '�'))
          : remotePaths.inbox
      )
    )
  )
  if ('projects' in list) await fillAvatars(send, 'inbox', inboxPeople(list))
  return list
}

/** `left`: Wer die Ansicht verlässt, wartet nicht weiter. */
export async function readInboxChat(send: Send, id: string, left: AbortSignal): Promise<RemoteInboxAnswer | Unread> {
  const chat = read(remoteInboxAnswer, await patient(() => send(remoteItems.inboxChat + id, undefined, left)))
  if ('contacts' in chat) await fillAvatars(send, 'inbox', chat.contacts)
  return chat
}

/** `right`: Das Gerät darf das nicht (mehr). */
export type InboxProblem = NonNullable<RemoteInboxDone['reason']> | 'right'

export async function actInInbox(
  send: Send,
  order: RemoteInboxOrder
): Promise<{ chat?: string | undefined; reason?: InboxProblem | undefined }> {
  const answer = await settled(send, remotePaths.inbox, order)
  if ('reason' in answer) return { reason: 'uncertain' }
  if (answer.status === 403) return { reason: 'right' }
  // Abgelehnt, bevor etwas geschah: Der Rechner kennt diese Unterhaltung so nicht mehr.
  if (answer.status === 400) return { reason: 'changed' }
  const done = v.safeParse(v.pipe(v.string(), v.parseJson(), remoteInboxDone), answer.text)
  return answer.status === 200 && done.success ? done.output : { reason: 'uncertain' }
}
