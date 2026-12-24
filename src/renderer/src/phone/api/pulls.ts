/** Pull Requests lesen. Einen Weg, daran etwas zu ändern, hat das Handy nicht. */
import {
  remotePullAnswer,
  remotePullList,
  remotePullSessions,
  type RemotePullAnswer,
  type RemotePullList,
  type RemotePullSessions
} from '../../../../shared/remote-pulls'
import { read, type Send, type Unread } from './sessions'
import { patient } from './starts'

export async function listPulls(send: Send): Promise<RemotePullList | Unread> {
  return read(remotePullList, await patient(() => send('/pulls')))
}

/** `left`: Wer die Ansicht verlässt, wartet nicht weiter. */
export async function readPull(send: Send, id: string, left: AbortSignal): Promise<RemotePullAnswer | Unread> {
  return read(remotePullAnswer, await patient(() => send('/pull/' + id, undefined, left)))
}

/** Welche Sessions der Liste zu ihm gehören und ob dort eine beginnen kann. */
export async function readPullSessions(
  send: Send,
  id: string,
  left: AbortSignal
): Promise<RemotePullSessions | Unread> {
  return read(remotePullSessions, await patient(() => send('/pull-sessions/' + id, undefined, left)))
}
