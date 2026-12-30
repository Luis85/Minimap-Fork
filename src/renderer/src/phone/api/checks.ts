/** Checks und Bitten um Zugriff lesen und entscheiden (checks/14). */
import * as v from 'valibot'
import { remotePaths } from '../../../../shared/remote'
import {
  checkContentPath,
  checkDocumentPath,
  pullChecksPath,
  remoteAccessList,
  remoteCheckContent,
  remoteCheckDocument,
  remoteCheckProjects,
  remoteCheckRefused,
  remotePullChecks,
  type RemoteAccess,
  type RemoteAccessDecision,
  type RemoteCheckContent,
  type RemoteCheckDocument,
  type RemoteCheckOrder,
  type RemoteCheckProject,
  type RemoteCheckRefusal,
  type RemotePullChecks
} from '../../../../shared/remote/checks'
import { patient } from './outcome'
import { read, type Send, type Unread } from './sessions'

/** `unconfirmed`: Ob es galt, ist offen; die neu gelesene Liste sagt es. */
export type CheckOutcome = 'done' | 'unconfirmed' | RemoteCheckRefusal

export async function listChecks(send: Send): Promise<RemoteCheckProject[] | Unread> {
  return read(remoteCheckProjects, await patient(() => send(remotePaths.checks)))
}
/** Die eigenen Checks eines Pull Requests. */
export async function listPullChecks(send: Send, project: string, pull: string): Promise<RemotePullChecks | Unread> {
  return read(remotePullChecks, await patient(() => send(pullChecksPath(project, pull))))
}
export async function listAccess(send: Send): Promise<RemoteAccess[] | Unread> {
  return read(remoteAccessList, await send(remotePaths.access))
}
/** `left`: Wer die Ansicht verlässt, wartet nicht weiter. */
export async function readCheckContent(
  send: Send,
  { project, name, pull }: { project: string; name: string; pull?: string },
  left: AbortSignal
): Promise<RemoteCheckContent | Unread> {
  return read(remoteCheckContent, await patient(() => send(checkContentPath(project, name, pull), undefined, left)))
}

/** Das Dokument eines Checks, wie es in diesem Commit steht (checks/24). */
export async function readCheckDocument(
  send: Send,
  { project, name, commit, pull }: { project: string; name: string; commit: string; pull?: string },
  left: AbortSignal
): Promise<RemoteCheckDocument | Unread> {
  const path = checkDocumentPath(project, name, commit, pull)
  return read(remoteCheckDocument, await patient(() => send(path, undefined, left)))
}

async function decide(send: Send, path: string, order: unknown): Promise<CheckOutcome> {
  const answer = await send(path, order)
  if ('reason' in answer) return 'unconfirmed'
  if (answer.status === 204) return 'done'
  if (answer.status === 403) return 'right'
  const refused = v.safeParse(v.pipe(v.string(), v.parseJson(), remoteCheckRefused), answer.text)
  return refused.success ? refused.output.reason : 'failed'
}
export const sendCheckOrder = (send: Send, order: RemoteCheckOrder): Promise<CheckOutcome> =>
  decide(send, remotePaths.checks, order)
export const sendAccess = (send: Send, decision: RemoteAccessDecision): Promise<CheckOutcome> =>
  decide(send, remotePaths.access, decision)
