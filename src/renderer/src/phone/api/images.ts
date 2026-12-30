/** Ein Bild lesen, das in einem Chat gesendet wurde (remote-control/227). */
import { imagePath } from '../../../../shared/remote'
import { remoteImage, type RemoteImage } from '../../../../shared/remote/images'
import { read, type Send, type Unread } from './sessions'
import { patient } from './outcome'

/** Das `index`-te Bild (ab 0) an der Nachricht, mit der der Auftrag `turn` begann. */
export async function readImage(
  send: Send,
  session: string,
  turn: string,
  index: number,
  left: AbortSignal
): Promise<RemoteImage | Unread> {
  return read(remoteImage, await patient(() => send(imagePath(session, turn, index), undefined, left)))
}
