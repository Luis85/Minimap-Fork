/** Macht aus den Meldungen der Arbeitsstände Ereignisse des Kerns (remote-control/239). */
import * as v from 'valibot'
import { environment } from '../../shared/contract/events/define'
import { workContextId } from '../../shared/contract/events/work-context'
import type { Disposable } from '../ports/disposable'
import type { EventSink } from '../ports/event-sink'
import type { WorkContexts } from '../work-contexts'

const whereSchema = v.object({ environment, context: workContextId })

export function publishContextChanges(
  contexts: Pick<WorkContexts, 'onChanged'>,
  events: Pick<EventSink, 'publish'>
): Disposable {
  return contexts.onChanged(({ kind, environment, id, session }) => {
    const where = v.safeParse(whereSchema, { environment, context: id })
    if (!where.success) return
    if (kind === 'access-revoked') events.publish('work-context.access-revoked', where.output)
    else events.publish('work-context.changed', { ...where.output, ...(session && { sessionId: session }) })
  })
}
