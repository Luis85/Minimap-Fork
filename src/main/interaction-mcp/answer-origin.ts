/**
 * Merkt vor jeder Antwort aus einem Fenster, dass sie vom Rechner kam (remote-control/432). Nur mit bekannter Herkunft geht
 * ein Chat später von selbst mit ihr weiter; lässt sie sich nicht sichern, gilt die Antwort trotzdem, und der Agent holt sie
 * selbst ab.
 */
import * as v from 'valibot'
import { interactionEventIdSchema } from '../../shared/interactions/ids'
import type { Interaction } from '../../shared/interactions/interaction'
import type { AnswerSenders } from '../ports/answer-senders'
import type { StoredController } from './stored-controller'

/** Berichte und Quiz haben eigene Wege, und was nur zur Kenntnis ist, fragt nichts. */
export const asksUser = ({ purpose, mode }: Interaction): boolean => purpose === 'decision' && mode !== 'informational'

const submission = v.object({ eventId: interactionEventIdSchema })

export function answersFromComputer(
  controller: StoredController,
  senders: Pick<AnswerSenders, 'note' | 'forget'>
): StoredController {
  return {
    ...controller,
    submit(id, raw) {
      const asked = controller.book().interactions[id]
      const read = v.safeParse(submission, raw)
      if (!asked || !asksUser(asked) || !read.success) return controller.submit(id, raw)
      const { sessionId } = asked.owner
      const { eventId } = read.output
      const noted = senders.note(sessionId, eventId, undefined)
      const sent = controller.submit(id, raw)
      if ('reason' in sent && 'isNew' in noted && noted.isNew) senders.forget(sessionId, eventId)
      return sent
    }
  }
}
