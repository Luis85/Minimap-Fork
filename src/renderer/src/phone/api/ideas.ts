/** Einen Draft-PR anlegen, aus einer Idee (remote-control/22) oder den Änderungen eines Chats (212): was wohin ginge und der Auftrag dazu. */
import * as v from 'valibot'
import { remoteItems, remotePaths } from '../../../../shared/remote'
import {
  remoteTarget,
  remotePublished,
  type PublishReason,
  type RemoteTarget,
  type RemotePublish
} from '../../../../shared/remote/publish'
import {
  remoteWork,
  remoteWorkDone,
  type RemoteWork,
  type RemoteWorkDone,
  type RemoteWorkOrder,
  type WorkReason
} from '../../../../shared/remote/work'
import { read, type Send, type Unread } from './sessions'
import { patient } from './outcome'

/** `unconfirmed`: Ob er entstand, ist offen; derselbe Aufruf klärt es. */
export type PublishProblem = PublishReason | 'unconfirmed'
export type WorkProblem = WorkReason | 'unconfirmed'

export async function readPlace(send: Send, id: string): Promise<RemoteTarget | Unread> {
  return read(remoteTarget, await patient(() => send(remoteItems.place + id)))
}

export async function readWork(send: Send, id: string): Promise<RemoteWork | Unread> {
  return read(remoteWork, await patient(() => send(remoteItems.work + id)))
}

async function publish<T>(
  send: Send,
  path: string,
  order: object,
  schema: v.GenericSchema<unknown, T>
): Promise<T | { reason: 'changed' | 'unconfirmed' }> {
  const answer = await patient(() => send(path, order))
  const status = 'status' in answer ? answer.status : undefined
  // Abgelehnt, bevor etwas geschah: Das Recht fehlt, oder der Auftrag passt nicht mehr zum Rechner.
  if (status === 403 || status === 400) return { reason: 'changed' }
  const done = 'text' in answer && v.safeParse(v.pipe(v.string(), v.parseJson(), schema), answer.text)
  return status === 200 && done && done.success ? done.output : { reason: 'unconfirmed' }
}

export async function publishIdea(send: Send, order: RemotePublish): Promise<PublishProblem | undefined> {
  const done = await publish(send, remotePaths.publish, order, remotePublished)
  return 'reason' in done ? done.reason : undefined
}

export function publishWork(send: Send, order: RemoteWorkOrder): Promise<RemoteWorkDone | { reason: 'unconfirmed' }> {
  return publish(send, remotePaths.publishWork, order, remoteWorkDone)
}
