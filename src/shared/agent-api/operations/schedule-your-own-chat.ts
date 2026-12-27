/**
 * „Den eigenen Chat wieder vorlegen“ (remote-control/139): Ein Agent lässt seinen eigenen Chat einmal nach einer Weile
 * wecken. Es gilt dieselbe Erlaubnis je Chat wie für die Abos (`wake-your-own-chat.ts`). Nachsehen und Zurücknehmen sind
 * selten und darum kein eigenes Werkzeug (höchstens 40, E104): Ein Agent ruft sie über `call-operation`.
 */
import * as v from 'valibot'
import { defineOperation } from '../define-operation'
import { PERMISSION_WAIT_MS } from './wake-your-own-chat'

/** Frühestens und spätestens nach so vielen Minuten. */
export const SOONEST_MINUTES = 5
export const LATEST_MINUTES = 24 * 60

const shared = { useCase: 'schedule-your-own-chat', access: 'view', callers: 'own-runs', needsApp: true } as const
const own = { 'no-own-chat': 'absent', unavailable: 'other' } as const
const nowhere = 'no-own-chat: you do not run in a chat of Minimap. unavailable: Remote Control is off.'

export const chatSchedule = defineOperation({
  ...shared,
  id: 'chat.schedule',
  mcpTool: true,
  effect: 'write',
  input: v.strictObject({
    minutes: v.pipe(v.number(), v.safeInteger()),
    reason: v.pipe(v.string(), v.regex(/\S/), v.maxLength(200))
  }),
  output: v.strictObject({ at: v.string() }),
  reasons: {
    ...own,
    pending: 'other',
    declined: 'other',
    'not-allowed': 'other',
    'too-soon': 'other',
    'too-late': 'other',
    'already-scheduled': 'other'
  },
  longestWaitMs: PERMISSION_WAIT_MS,
  description:
    'Wakes the chat you are running in once, after "minutes" minutes, to look at something again. Then end your turn. ' +
    'Prefer chat_subscribe when an event or a file tells you. "reason" is one line that the human sees on their phone ' +
    `and that comes back to you with the message. At least ${SOONEST_MINUTES} minutes, at most ${LATEST_MINUTES}, and ` +
    'one open at a time. The human is asked once per chat, for this and chat_subscribe together. pending: they have ' +
    'not answered yet; call again with the same input before you end your turn, because an open question ends with it. ' +
    'declined: they said no; do not ask again. not-allowed: they took the permission back; only they can give it ' +
    `again. too-soon: less than ${SOONEST_MINUTES} minutes. too-late: more than ${LATEST_MINUTES} minutes. ` +
    'already-scheduled: one is open; take it back first. chat.scheduled shows what is ' +
    `open, chat.unschedule takes it back; if they are not among your tools, use call-operation with that id. ${nowhere}`,
  example: { minutes: 30, reason: 'Check whether the migration finished' }
})

export const chatScheduled = defineOperation({
  ...shared,
  id: 'chat.scheduled',
  effect: 'read',
  input: v.strictObject({}),
  output: v.strictObject({
    allowed: v.boolean(),
    scheduled: v.optional(v.strictObject({ at: v.string(), reason: v.string() }))
  }),
  reasons: own,
  description:
    'Shows when the chat you are running in wakes again and why, as set with chat_schedule. "allowed" says whether the ' +
    `human has given the permission. ${nowhere}`,
  example: {}
})

export const chatUnschedule = defineOperation({
  ...shared,
  id: 'chat.unschedule',
  effect: 'write',
  input: v.strictObject({}),
  output: v.strictObject({ ended: v.boolean() }),
  reasons: own,
  description: `Takes back what you set with chat_schedule. "ended" is false when nothing was open. ${nowhere}`,
  example: {}
})

/** Warum eine Wiedervorlage nicht zustande kam. */
export type ScheduleRefusal = keyof typeof chatSchedule.reasons
