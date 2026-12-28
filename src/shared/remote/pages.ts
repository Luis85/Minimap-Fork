/**
 * Berichte auf dem Handy (remote-control/143): was der Rechner schickt, was er annimmt. Verweise löst der Rechner auf;
 * das Handy macht nur antippbar, was `links` nennt, jede andere Nummer oder Adresse bleibt Text.
 */
import * as v from 'valibot'
import { PAGE_RETENTIONS } from '../interactions/retention'
import { reportFrameSchema } from '../interactions/quick/report'
import { remoteItems } from './index'
import { remotePageLinks } from './page-link'
import { remotePageRow } from './page-row'

const uuid = v.pipe(v.string(), v.uuid())
/** `ask`: Noch hat niemand entschieden, ein Agent fragt selbst. */
const access = v.picklist(['on', 'off', 'ask'])

export const remotePageList = v.object({
  /** Die zuletzt geänderte zuerst. */
  rows: v.array(remotePageRow),
  /** Je offenem Projekt, ob seine Chats Berichte anlegen dürfen. */
  projects: v.array(v.object({ id: v.string(), name: v.string(), access })),
  /** Wie lange der Rechner sie aufbewahrt (remote-control/256); ändern lässt es sich nur dort. */
  retention: v.optional(v.picklist(PAGE_RETENTIONS))
})
export type RemotePageList = v.InferOutput<typeof remotePageList>

const remotePage = v.object({
  row: remotePageRow,
  /** Fehlt bei einer Seite, die nur der Rechner zeigt. */
  report: v.optional(reportFrameSchema),
  /** Eine eigene Seite: wo der Rahmen sie lädt. Mit einer neuen Fassung ändert sich die Adresse. */
  draft: v.optional(v.pipe(v.string(), v.regex(/^\/draft\/[0-9a-f]{64}\/[\w.-]+$/))),
  links: remotePageLinks
})
export type RemotePage = v.InferOutput<typeof remotePage>
/** Die Erweiterung antwortet nicht. */
export const remotePageAnswer = v.union([remotePage, v.object({ reason: v.literal('unavailable') })])
export type RemotePageAnswer = v.InferOutput<typeof remotePageAnswer>

/** Ein Ticket zum Lesen; `ticket` ist Bereich und Nummer, etwa `remote-control/143`. */
export const remotePageTicket = v.object({
  ticket: v.string(),
  title: v.string(),
  text: v.string(),
  /** Die Chats, die damit verknüpft sind (remote-control/274), soweit das Handy sie kennt. */
  sessions: v.optional(v.array(v.string()))
})
export type RemotePageTicket = v.InferOutput<typeof remotePageTicket>

export const pageTicketPath = (page: string, ticket: string): string => `${remoteItems.pageTicket}${page}/${ticket}`

/** Ob die Chats eines Projekts Berichte anlegen dürfen; braucht das Recht, Freigaben zu erteilen. */
export const remotePageOrder = v.strictObject({ project: uuid, on: v.boolean() })
export type RemotePageOrder = v.InferOutput<typeof remotePageOrder>
export const remotePageDone = v.object({
  reason: v.optional(v.picklist(['missing', 'unavailable', 'unsaved']))
})
export type RemotePageDone = v.InferOutput<typeof remotePageDone>
