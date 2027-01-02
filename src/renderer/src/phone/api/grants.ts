/** Bitten um eine Freigabe lesen und entscheiden (checks/11). */
import * as v from 'valibot'
import { remotePaths } from '../../../../shared/remote'
import {
  remoteGrantList,
  remoteGrantRefused,
  type RemoteGrant,
  type RemoteGrantRefusal
} from '../../../../shared/remote/grants'
import { read, type Send, type Unread } from './sessions'

/** `unconfirmed`: Ob sie galt, ist offen; die neu gelesene Liste sagt es. */
export type GrantOutcome = 'done' | 'unconfirmed' | RemoteGrantRefusal

export async function listGrants(send: Send): Promise<RemoteGrant[] | Unread> {
  return read(remoteGrantList, await send(remotePaths.grants))
}

export async function sendGrant(
  send: Send,
  { projectId, request }: RemoteGrant,
  decision: 'grant' | 'decline'
): Promise<GrantOutcome> {
  const order = { project: projectId, request: request.id, seen: request.seen, decision, confirmed: true }
  const answer = await send(remotePaths.grants, order)
  if ('reason' in answer) return 'unconfirmed'
  if (answer.status === 204) return 'done'
  if (answer.status === 403) return 'right'
  const refused = v.safeParse(v.pipe(v.string(), v.parseJson(), remoteGrantRefused), answer.text)
  return refused.success ? refused.output.reason : 'failed'
}
