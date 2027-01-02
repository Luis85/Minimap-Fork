/** Berichte und die Tickets darin lesen, und ob Chats welche anlegen dürfen (remote-control/143). */
import * as v from 'valibot'
import { remoteItems, remotePaths } from '../../../../shared/remote'
import {
  pageTicketPath,
  remotePageAnswer,
  remotePageDone,
  remotePageList,
  remotePageTicket,
  type RemotePageAnswer,
  type RemotePageDone,
  type RemotePageList,
  type RemotePageOrder,
  type RemotePageTicket
} from '../../../../shared/remote/pages'
import { read, type Send, type Unread } from './sessions'
import { patient } from './outcome'

export async function listPages(send: Send): Promise<RemotePageList | Unread> {
  return read(remotePageList, await patient(() => send(remotePaths.pages)))
}

/** `left`: Wer die Ansicht verlässt, wartet nicht weiter. */
export async function readPage(send: Send, id: string, left: AbortSignal): Promise<RemotePageAnswer | Unread> {
  return read(remotePageAnswer, await patient(() => send(remoteItems.page + id, undefined, left)))
}

export async function readPageTicket(
  send: Send,
  page: string,
  ticket: string,
  left: AbortSignal
): Promise<RemotePageTicket | Unread> {
  return read(remotePageTicket, await patient(() => send(pageTicketPath(page, ticket), undefined, left)))
}

/** `right`: Das Gerät darf das nicht (mehr). */
export type PageProblem = NonNullable<RemotePageDone['reason']> | 'right' | 'uncertain'

/** Zweimal dasselbe schadet nicht: Ging die Antwort verloren, zeigt die Liste den Stand. */
export async function allowPages(send: Send, order: RemotePageOrder): Promise<PageProblem | undefined> {
  const answer = await send(remotePaths.pages, order)
  if ('reason' in answer) return 'uncertain'
  if (answer.status === 403) return 'right'
  const done = v.safeParse(v.pipe(v.string(), v.parseJson(), remotePageDone), answer.text)
  return answer.status === 200 && done.success ? done.output.reason : 'uncertain'
}
