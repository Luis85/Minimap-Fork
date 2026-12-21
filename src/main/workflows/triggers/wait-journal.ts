import type { EventId } from '../../../shared/brands'
import type { CoreEvent } from '../../../shared/contract/events'
import type { TriggerSources } from './sources'
import { after } from './events'

/** Je Durchgang höchstens zwanzig Seiten. Bei weiterem Inhalt bleibt die letzte
 * geprüfte Kennung für den nächsten Durchgang erhalten. */
export async function scanWait(
  start: EventId,
  since: NonNullable<TriggerSources['since']>,
  matches: (event: CoreEvent) => boolean
) {
  let cursor = start
  const seen = new Set<EventId>([start])
  for (let page = 0; page < 20; page++) {
    const result = await since(cursor)
    if ('reason' in result) return result
    const before = cursor
    for (const event of result.events) {
      if (seen.has(event.id) || !after(event.id, cursor)) continue
      cursor = event.id
      seen.add(cursor)
      if (matches(event)) return { match: event }
    }
    if (!result.more) return { reason: 'end' } as const
    if (cursor === before) return { reason: 'stalled' } as const
  }
  return { reason: 'limit', cursor } as const
}
