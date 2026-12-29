/** Die Antwort auf die Frage eines Agenten (remote-control/431). */
import { remotePaths } from '../../../../shared/remote'
import { remoteAnswered, type RemoteAnswer, type RemoteAnswered } from '../../../../shared/remote/question'
import { read, type Send } from './sessions'

/**
 * Riss die Verbindung ab, geht dieselbe Antwort sofort noch einmal hinaus: Ihre `eventId` zählt am Rechner nur einmal.
 * Kommt auch die nicht durch, ist offen, ob eine ankam.
 */
export async function answerQuestion(send: Send, order: RemoteAnswer): Promise<RemoteAnswered | { reason: 'offline' }> {
  const first = read(remoteAnswered, await send(remotePaths.answer, order))
  if (!('reason' in first) || first.reason !== 'offline') return first
  const second = read(remoteAnswered, await send(remotePaths.answer, order))
  return 'reason' in second && second.reason === 'offline' ? { reason: 'offline' } : second
}
