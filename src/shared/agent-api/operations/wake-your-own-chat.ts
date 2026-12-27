/**
 * „Den eigenen Chat wecken lassen“ (remote-control/138): Ein Agent abonniert für seinen eigenen Chat Ereignisse des Katalogs
 * oder eine Datei des Projekts und arbeitet weiter, sobald sie eintreten. Wie `chat.rename` nimmt keine Operation eine
 * Session. Der Mensch erlaubt es je Chat einmal, darum genügt die Stufe „Ansicht“.
 */
import * as v from 'valibot'
import { defineOperation } from '../define-operation'

/** So viele Abos hat ein Chat höchstens. */
export const MOST_SUBSCRIPTIONS = 10
/** So lange gilt ein Abo höchstens und ohne Angabe. */
export const MOST_DAYS = 7
/** So lange wartet ein Aufruf auf den Menschen; danach antwortet er `pending`. */
export const PERMISSION_WAIT_MS = 30_000

const useCase = 'wake-your-own-chat'
const text = v.pipe(v.string(), v.maxLength(500))
const where = v.record(v.string(), v.union([text, v.strictObject({ prefix: text })]))
const target = { event: v.optional(v.string()), where: v.optional(where), file: v.optional(v.string()) }
const shared = { useCase, access: 'view', callers: 'own-runs', mcpTool: true, needsApp: true } as const
const own = { 'no-own-chat': 'absent', unavailable: 'other' } as const

export const chatSubscribe = defineOperation({
  ...shared,
  id: 'chat.subscribe',
  effect: 'write',
  input: v.strictObject({
    event: v.optional(v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))),
    where: v.optional(where),
    file: v.optional(v.pipe(v.string(), v.nonEmpty(), v.maxLength(1000))),
    once: v.optional(v.boolean()),
    days: v.optional(v.pipe(v.number(), v.safeInteger(), v.minValue(1), v.maxValue(MOST_DAYS)))
  }),
  output: v.strictObject({ subscription: v.string(), until: v.string() }),
  reasons: {
    ...own,
    pending: 'other',
    declined: 'other',
    'not-allowed': 'other',
    'unknown-event': 'other',
    'invalid-filter': 'other',
    'needs-branch': 'other',
    'needs-branch-or-checkout': 'other',
    'needs-number-or-branch': 'other',
    'no-file': 'other',
    'too-many-subscriptions': 'other'
  },
  longestWaitMs: PERMISSION_WAIT_MS,
  description:
    'Wakes the chat you are running in when something happens: Minimap sends you a message and you go on with what you ' +
    'know. Subscribe instead of polling, then end your turn. Give either "event" with an optional "where", or "file", ' +
    'a text file of the project. autopilots_events lists the events with the fields "where" can filter by, for example ' +
    'the checks of one pull request. New commits need a filter with a whole value, never a prefix: ' +
    'pull-requests.branch-pushed (any branch on GitHub, such as main) needs "branch", git.head-moved "branch" or ' +
    '"checkout", pull-requests.commit-pushed "number" or "branch"; several branches take several subscriptions. ' +
    'pull-requests.comment-added counts comments by people with write access only; "where": {"author": "outsider"} ' +
    'hears everyone else and asks the human again. Only what happens from now on counts, and nothing you cause yourself. "once": ' +
    `true ends the subscription with its first hit; otherwise it lasts "days" days, at most ${MOST_DAYS}. The message ` +
    'names the event, ids, numbers and fixed words only; read the details yourself. While you work, hits wait and ' +
    'arrive together in one message, at most one every two minutes. The same target again renews its subscription. ' +
    'The human is asked once per chat. pending: they have not answered yet; call again with the same input before you ' +
    'end your turn, because an open question ends with it. declined: they said no; do not ask again. not-allowed: they ' +
    'took the permission back; only they can give it again. unknown-event: no such event, its extension is off, or not ' +
    'exactly one of event and file was given. invalid-filter: "where" does not fit the event. ' +
    'needs-branch, needs-branch-or-checkout, needs-number-or-branch: "where" must name that; nothing was subscribed. no-file: no such text ' +
    `file in the project. too-many-subscriptions: this chat has ${MOST_SUBSCRIPTIONS}; end one first. no-own-chat: you ` +
    'do not run in a chat of Minimap. unavailable: Remote Control is off.',
  example: { event: 'pull-requests.checks-finished', where: { number: '12' }, once: true }
})

export const chatSubscriptions = defineOperation({
  ...shared,
  id: 'chat.subscriptions',
  effect: 'read',
  input: v.strictObject({}),
  output: v.strictObject({
    allowed: v.boolean(),
    subscriptions: v.array(
      v.strictObject({ subscription: v.string(), ...target, once: v.boolean(), until: v.string() })
    )
  }),
  reasons: own,
  description:
    'Lists what wakes the chat you are running in, as subscribed with chat_subscribe. "allowed" says whether the human ' +
    'has given the permission. no-own-chat: you do not run in a chat of Minimap. unavailable: Remote Control is off.',
  example: {}
})

export const chatUnsubscribe = defineOperation({
  ...shared,
  id: 'chat.unsubscribe',
  effect: 'write',
  input: v.strictObject({ subscription: v.optional(v.pipe(v.string(), v.nonEmpty(), v.maxLength(100))) }),
  output: v.strictObject({ ended: v.number() }),
  reasons: own,
  description:
    'Ends one subscription of the chat you are running in, or all of them without "subscription". "ended" says how ' +
    'many ended. no-own-chat: you do not run in a chat of Minimap. unavailable: Remote Control is off.',
  example: {}
})

/** Warum ein Abo nicht begann. */
export type SubscribeRefusal = keyof typeof chatSubscribe.reasons
