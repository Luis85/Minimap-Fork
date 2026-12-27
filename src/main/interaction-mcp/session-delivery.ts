/** agent-harness/13, Q28: Ein ausdrücklich erlaubter Hinweis an die native Session.
 * Nur der Controller liefert Antworten aus und bestätigt sie mit ackThrough. */
import type { AgentApiAnswer } from '../../shared/agent-api/mcp-face'
import type { AbsolutePath } from '../../shared/brands'
import type { OutstandingDelivery } from '../../shared/interactions/delivery'
import { newToolName } from '../../shared/interactions/operation-names'
import type { Logger } from '../ports/logger'

type Target = Pick<OutstandingDelivery, 'sessionId' | 'interactionId' | 'eventId'>

/** Nur für das einzelne Ereignis und den freigegebenen Stand der freien Session.
 * Der Erteiler beendet signal bei Widerruf. Der Aufruf bleibt an die Erweiterung
 * gebunden (E161, E216), ohne gespeichertes Token oder Rechte des Fensters. */
export interface DeliveryGrant extends Target {
  environment: AbsolutePath
  expectedSequence: number
  signal: AbortSignal
  call(
    operation: 'sessions.send',
    input: { session: Target['sessionId']; prompt: string; expectedSequence: number; commandId: string },
    options: { environment: AbsolutePath; signal: AbortSignal }
  ): Promise<AgentApiAnswer>
}

export interface SessionDelivery {
  grant?: DeliveryGrant | undefined
  enabled(environment: AbsolutePath): boolean
  deliveries(environment: string): readonly OutstandingDelivery[]
  onChange(listener: (environment: string, waiting?: Target['interactionId']) => void): () => void
  log: Pick<Logger, 'error'>
}

export function followSessionDelivery(parts: SessionDelivery): () => void {
  const grant = parts.grant
  if (!grant || grant.signal.aborted) return () => {}
  const { environment, sessionId, interactionId, eventId, expectedSequence } = grant
  const current = () =>
    parts.enabled(environment) &&
    parts
      .deliveries(environment)
      .some(
        (job) =>
          job.interactionId === interactionId &&
          job.eventId === eventId &&
          job.sessionId === sessionId &&
          job.status !== 'waiting'
      )
  if (!current()) return () => {}

  // Eine Neuzuordnung, Bestätigung oder ein offenes Warten während der
  // Prüfung am Tor nimmt den Hinweis zurück. Die Seite bleibt unangetastet.
  const lifetime = new AbortController()
  const signal = AbortSignal.any([grant.signal, lifetime.signal])
  const stop = () => lifetime.abort()
  const off = parts.onChange((id, waiting) => {
    // waiting wird vor dem Eintrag in die Warteliste angekündigt. deliveries kennt es erst danach.
    if (id !== environment) return
    if (waiting === undefined ? !current() : waiting === interactionId) stop()
  })
  signal.addEventListener('abort', off, { once: true })
  const send = async () => {
    try {
      await grant.call(
        'sessions.send',
        {
          session: sessionId,
          expectedSequence,
          commandId: 'interaction:' + interactionId + ':' + eventId,
          prompt: `Read the pending response for interaction ${interactionId} with ${newToolName('get_response')}. Acknowledge it only after processing it.`
        },
        { environment, signal }
      )
    } catch (error) {
      if (!signal.aborted) parts.log.error('Hinweis auf eine Antwort zustellen', error)
    } finally {
      stop()
    }
  }
  void send()
  return stop
}
