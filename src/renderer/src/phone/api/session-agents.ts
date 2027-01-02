/** Sessions an einen Agenten hängen oder lösen (remote-control/535). */
import { remotePaths } from '../../../../shared/remote'
import { remoteAssigned, type AssignRefusal, type RemoteAssignment } from '../../../../shared/remote/agent-sessions'
import { read, type Send, type Unread } from './sessions'

export type NotAssigned = AssignRefusal | Unread['reason']

/** Ohne Grund ist es geschehen. */
export const assignAgent = async (send: Send, order: RemoteAssignment): Promise<NotAssigned | undefined> =>
  read(remoteAssigned, await send(remotePaths.assign, order)).reason
