/**
 * Die Inbox auf dem Handy (remote-control/80): was der Rechner schickt, was er annimmt. Zeiten sind Dauern, denn die Uhr
 * des Handys kann anders gehen.
 */
import * as v from 'valibot'
import { remoteAvatar } from './avatars'
import {
  inboxContact,
  inboxGlance,
  inboxHalt,
  inboxMessageView,
  inboxMove,
  inboxOrder,
  inboxRefusals,
  type InboxGlance
} from '../inbox-view'

const contact = v.object({ ...inboxContact.entries, avatar: v.exactOptional(remoteAvatar) })
export const inboxSearchPath = '/inbox-search/'
const uuid = v.pipe(v.string(), v.uuid())
const ago = v.pipe(v.number(), v.minValue(0))
const { updatedAt: _updatedAt, ...glance } = inboxGlance.entries

export const remoteInboxRow = v.object({
  ...glance,
  /** Name des offenen Projekts. */
  project: v.string(),
  projectId: v.exactOptional(uuid),
  /** So lange liegt die letzte Nachricht zurück. */
  quietMs: ago
})
export type RemoteInboxRow = v.InferOutput<typeof remoteInboxRow>

export const remoteInboxList = v.object({
  rows: v.array(remoteInboxRow),
  /** Je offenem Projekt (`RemoteProject`), an wen eine neue Unterhaltung gehen kann; ohne `contacts` ließ sich die Inbox nicht lesen. */
  projects: v.array(
    v.object({
      id: v.string(),
      name: v.string(),
      agentChats: v.exactOptional(v.literal(true)),
      contacts: v.optional(v.array(contact)),
      /** Deaktivierte Agenten: Sie behalten ihre Sessions (535). */
      resting: v.exactOptional(v.array(contact)),
      /** Die anderen offenen Arbeitskopien mit derselben Inbox (`RemoteProject`). */
      copies: v.exactOptional(v.array(v.string()))
    })
  )
})
export type RemoteInboxList = v.InferOutput<typeof remoteInboxList>

const { at: _at, ...message } = inboxMessageView.entries
const remoteInboxChat = v.object({
  row: remoteInboxRow,
  messages: v.array(v.object({ ...message, agoMs: ago })),
  /** So viele ältere stehen nur am Rechner. */
  earlier: v.number(),
  orders: v.array(inboxOrder),
  halt: v.exactOptional(inboxHalt),
  contacts: v.array(contact)
})
export type RemoteInboxChat = v.InferOutput<typeof remoteInboxChat>
export const remoteInboxAnswer = v.union([remoteInboxChat, v.object({ reason: v.literal('unavailable') })])
export type RemoteInboxAnswer = v.InferOutput<typeof remoteInboxAnswer>

/** `request`: dieselbe Kennung, derselbe Auftrag. `project` nur für eine neue Unterhaltung. */
export const remoteInboxOrder = v.strictObject({ request: uuid, project: v.optional(uuid), move: inboxMove })
export type RemoteInboxOrder = v.InferOutput<typeof remoteInboxOrder>
/** Ohne `reason` ist es getan; `chat` nennt die Unterhaltung. */
export const remoteInboxDone = v.object({
  chat: v.optional(v.string()),
  reason: v.optional(v.picklist([...inboxRefusals, 'unavailable']))
})
export type RemoteInboxDone = v.InferOutput<typeof remoteInboxDone>

/** Eine Zeile mit der Dauer seit ihrer letzten Nachricht statt des Zeitpunkts. */
export function inboxRow(
  { updatedAt, ...row }: InboxGlance,
  project: string,
  now: number,
  projectId?: string
): RemoteInboxRow {
  return { ...row, project, ...(projectId && { projectId }), quietMs: Math.max(0, now - updatedAt) }
}
