/** Die Antwort auf die Frage eines Agenten (remote-control/431). */
import { remotePaths } from '../../../../shared/remote'
import { remoteAnswered, type RemoteAnswer, type RemoteAnswered } from '../../../../shared/remote/question'
import { read, type Send } from './sessions'

type Reply = RemoteAnswered | { reason: 'offline' | 'right' }

/**
 * Riss die Verbindung ab, geht dieselbe Antwort sofort noch einmal hinaus: Ihre `eventId` zählt am Rechner nur einmal.
 * Kommt auch die nicht durch, ist offen, ob eine ankam. `right`: Das Gerät darf nicht mehr antworten.
 */
export async function answerQuestion(send: Send, order: RemoteAnswer): Promise<Reply> {
  const first = await once(send, order)
  return 'reason' in first && first.reason === 'offline' ? once(send, order) : first
}
async function once(send: Send, order: RemoteAnswer): Promise<Reply> {
  const reply = await send(remotePaths.answer, order)
  return 'status' in reply && reply.status === 403 ? { reason: 'right' } : read(remoteAnswered, reply)
}
