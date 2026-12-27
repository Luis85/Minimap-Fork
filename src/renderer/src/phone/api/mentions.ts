/** Einträge aus Minimap suchen (remote-control/246). */
import { findPath } from '../../../../shared/remote'
import {
  remoteFound,
  type FindScope,
  type RemoteFound,
  type RemoteMentionRef
} from '../../../../shared/remote/mentions'
import { read, type Send, type Unread } from './sessions'
import { patient } from './starts'

export async function findMentions(
  send: Send,
  scope: FindScope,
  query: string,
  left: AbortSignal
): Promise<RemoteFound | Unread> {
  return read(remoteFound, await patient(() => send(findPath(scope, query), undefined, left)))
}

/** Was davon zum Rechner geht: nie der Titel. */
export const refsOf = (list: readonly RemoteMentionRef[]): RemoteMentionRef[] =>
  list.map(({ kind, id }) => ({ kind, id }))
