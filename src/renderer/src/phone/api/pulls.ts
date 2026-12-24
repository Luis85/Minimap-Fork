/** Pull Requests lesen. Einen Weg, daran etwas zu ändern, hat das Handy nicht. */
import {
  remotePullAnswer,
  remotePullList,
  type RemotePullAnswer,
  type RemotePullList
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
