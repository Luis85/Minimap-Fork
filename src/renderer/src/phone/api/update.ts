/** Was der Rechner zum letzten Update der App sagt (remote-control/122). */
import { remotePaths } from '../../../../shared/remote'
import { remoteUpdate, type RemoteUpdate } from '../../../../shared/remote/update'
import { patient } from './outcome'
import { read, type Send, type Unread } from './sessions'

export async function readUpdate(send: Send): Promise<RemoteUpdate | Unread> {
  return read(remoteUpdate, await patient(() => send(remotePaths.update)))
}
