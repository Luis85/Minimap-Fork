/** Einträge aus Minimap suchen (remote-control/246). */
import { findPath } from '../../../../shared/remote'
import {
  refOf,
  remoteFound,
  type FindScope,
  type RemoteFound,
  type RemoteMentionRef
} from '../../../../shared/remote/mentions'
import { read, type Send, type Unread } from './sessions'
import { patient } from './outcome'

export async function findMentions(
  send: Send,
  scope: FindScope,
  query: string,
  left: AbortSignal
): Promise<RemoteFound | Unread> {
  return read(remoteFound, await patient(() => send(findPath(scope, query), undefined, left)))
}

/** Was davon zum Rechner geht. */
export const refsOf = (list: readonly RemoteMentionRef[]): RemoteMentionRef[] => list.map(refOf)
