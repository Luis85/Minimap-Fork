/**
 * Anwendungsfall „Dem folgen, was geschieht“ (agenten-zugriff/42, ADR 0027): `events.subscribe` ist der Strom der
 * Ereignisse des Ordners des Aufrufers. Welche Arten es gibt, sagt der Ereigniskatalog (`forCallers`): Was dort nicht
 * freigegeben ist, etwa `access.*`, kommt nie. Ereignisse tragen Kennungen und Wörter, keine Inhalte (Q31).
 */
import * as v from 'valibot'
import { eventIdSchema } from '../../brands'
import { JOURNAL_PAGE } from '../../contract/events/since'
import { coreEvents, type CoreEventName } from '../../contract/events'
import { defineOperation } from '../define-operation'

/** Die Arten, die der Ereigniskatalog für Aufrufer des Katalogs freigibt. */
export const CALLER_EVENTS = coreEvents
  .filter((entry) => 'forCallers' in entry && entry.forCallers === true)
  .map(({ name }) => name) as [CoreEventName, ...CoreEventName[]]

const callerEvent = v.object({
  id: eventIdSchema,
  name: v.string(),
  at: v.number(),
  payload: v.record(v.string(), v.unknown())
})

export const eventsSubscribe = defineOperation({
  id: 'events.subscribe',
  kind: 'stream',
  useCase: 'follow-what-happens',
  access: 'see',
  effect: 'read',
  needsApp: true,
  input: v.object({
    /** Ohne Angabe jede freigegebene Art. */
    names: v.optional(v.pipe(v.array(v.picklist(CALLER_EVENTS)), v.minLength(1), v.maxLength(CALLER_EVENTS.length))),
    /** Die `id` des letzten Ereignisses, das der Aufrufer sah. */
    after: v.optional(eventIdSchema)
  }),
  snapshot: v.object({
    /** Ab hier zählt der Strom: als `after` beim nächsten Abonnieren; `null`, solange seit dem Start nichts geschah. */
    cursor: v.nullable(eventIdSchema),
    events: v.pipe(v.array(callerEvent), v.maxLength(JOURNAL_PAGE))
  }),
  change: callerEvent,
  reasons: {},
  description:
    'Follows the events of your environment: sessions, tickets, files, workflow runs, git, worktrees, pull requests, inbox. Payloads carry identifiers, never content. The snapshot names the cursor to start from; pass the id of the last event you saw as after to get what you missed in snapshot.events. If that is too long ago, the snapshot says missed and has no events: read the current state again. names limits the stream to these events.'
})
