/** Eigene Gruppen lesen und ändern (remote-control/120). */
import {
  remoteGroupDone,
  remoteGroups,
  type RemoteGroup,
  type RemoteGroupDone,
  type RemoteGroupOrder
} from '../../../../shared/remote/groups'
import { remotePaths } from '../../../../shared/remote'
import { read, type Send, type Unread } from './sessions'

export type GroupRefusal = NonNullable<RemoteGroupDone['reason']> | Unread['reason']

export const listGroups = async (send: Send): Promise<RemoteGroup[] | Unread> =>
  read(remoteGroups, await send(remotePaths.groups))

/** Ohne Grund ist es geschehen. */
export const orderGroup = async (send: Send, order: RemoteGroupOrder): Promise<GroupRefusal | undefined> =>
  read(remoteGroupDone, await send(remotePaths.groups, order)).reason
