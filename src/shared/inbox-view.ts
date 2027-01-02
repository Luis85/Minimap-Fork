/**
 * Unterhaltungen der Inbox, wie sie außerhalb ihrer Erweiterung zu sehen sind (remote-control/80): Zeile, geöffnete
 * Unterhaltung und was sich darin tun lässt. Die Inbox füllt es (`inbox-chats`), *Remote Control* reicht es weiter.
 */
import { agentAvatarSchema } from './agent-profiles/avatar'
import * as v from 'valibot'

/** Warum eine Unterhaltung dich braucht. `approval`: Ein Agent wartet auf den Start. `account`: Sein Konto ist nicht bereit. */
const inboxAsks = v.picklist([
  'question',
  'decision',
  'permission',
  'approval',
  'failed',
  'uncertain',
  'limit',
  'stuck',
  'account'
])
export type InboxAsk = v.InferOutput<typeof inboxAsks>

/** Ein Agent als Empfänger: seine Adresse und sein Name. */
export const inboxContact = v.object({
  address: v.string(),
  name: v.string(),
  avatar: v.exactOptional(agentAvatarSchema),
  role: v.exactOptional(v.string()),
  /** Er liest nur und ändert nichts im Projekt. */
  readOnly: v.exactOptional(v.literal(true))
})
export type InboxContact = v.InferOutput<typeof inboxContact>

export const inboxGlance = v.object({
  id: v.string(),
  title: v.string(),
  /** Die Namen der Agenten darin. */
  agents: v.array(v.string()),
  /** Stabile Adressen in der Reihenfolge des Fadens. Ältere Rechner liefern nur Namen. */
  members: v.exactOptional(v.array(v.string())),
  lead: v.exactOptional(v.string()),
  primary: v.exactOptional(v.literal(true)),
  latest: v.exactOptional(v.string()),
  prompt: v.exactOptional(v.string()),
  askedAt: v.exactOptional(v.number()),
  archived: v.exactOptional(v.literal(true)),
  /** Wann die letzte Nachricht kam (ms seit 1970). */
  updatedAt: v.number(),
  /** Ihr Anfang in einer Zeile. */
  excerpt: v.string(),
  asks: v.exactOptional(inboxAsks),
  /** Ein Agent arbeitet gerade daran. */
  running: v.exactOptional(v.literal(true))
})
export type InboxGlance = v.InferOutput<typeof inboxGlance>

export const inboxMessageView = v.object({
  id: v.string(),
  /** Der Name des Absenders; fehlt bei dir. */
  from: v.exactOptional(v.string()),
  /** Agentenadresse zur eindeutigen Zuordnung bei gleichen Namen. */
  fromAddress: v.exactOptional(v.string()),
  at: v.number(),
  body: v.string(),
  /** Der Text ist gekürzt. */
  cut: v.exactOptional(v.literal(true)),
  /** Eine Frage an dich, die noch offen ist. */
  asks: v.exactOptional(
    v.object({
      /** Eine Entscheidung braucht eine der Möglichkeiten, eine Frage nicht. */
      decision: v.boolean(),
      options: v.array(v.string()),
      reason: v.exactOptional(v.string()),
      impact: v.exactOptional(v.string()),
      recommendation: v.exactOptional(v.string())
    })
  )
})
export type InboxMessageView = v.InferOutput<typeof inboxMessageView>

/**
 * Warum ein Auftrag nicht läuft (remote-control/504). `busy`: Ein anderer Lauf geht vor. `locked`: Der Ordner ist gerade
 * gesperrt, etwa während eines Commits. `journal`: Bis zum Neustart beginnt nichts. `mailbox`: Sein eigenes Programm holt
 * ihn ab. `unstarted`: Zu dieser Nachricht beginnt sicher nichts mehr. `pending`: Noch begann nichts, es kann aber folgen.
 * `folder-closed`: Der Ordner, aus dem die Nachricht kommt, ist am Rechner nicht offen.
 */
const inboxWhy = v.picklist([
  'paused',
  'agent-paused',
  'busy',
  'limit',
  'timeout',
  'account',
  'model',
  'rights',
  'mailbox',
  'interrupted',
  'locked',
  'journal',
  'unstarted',
  'pending',
  'folder-closed'
])
export type InboxWhy = v.InferOutput<typeof inboxWhy>

/** Einen Grund aus einer neueren Fassung lässt eine ältere Seite weg, statt die ganze Unterhaltung abzulehnen. */
const knownWhy = v.fallback(v.optional(inboxWhy), undefined)

const inboxOrderActions = ['run', 'retry', 'stop', 'cancel'] as const
/** Ein offener Auftrag an einen Agenten und was sich mit ihm tun lässt. */
export const inboxOrder = v.object({
  id: v.string(),
  agent: v.string(),
  state: v.picklist(['queued', 'approval', 'running', 'failed', 'uncertain', 'blocked']),
  actions: v.array(v.picklist(inboxOrderActions)),
  why: v.exactOptional(knownWhy),
  /** Wie es weitergeht, entscheidet jemand am Rechner. */
  elsewhere: v.exactOptional(v.literal(true))
})
export type InboxOrder = v.InferOutput<typeof inboxOrder>

/** Ob der Nutzer die Inbox anhielt; fehlt bei Rechnern, die `halt` noch nicht kennen. */
export const inboxHalt = v.object({ paused: v.boolean() })

const id = v.pipe(v.string(), v.uuid())
const address = v.pipe(v.string(), v.maxLength(106), v.regex(/^agent:[a-z0-9]+(?:-[a-z0-9]+)*$/))
const body = v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(8_000))
/** Was jemand in der Inbox tut. */
export const inboxMove = v.variant('kind', [
  /** Antwortet auf eine offene Frage; `option`: die wievielte Möglichkeit. */
  v.strictObject({
    kind: v.literal('answer'),
    chat: id,
    message: id,
    option: v.optional(v.pipe(v.number(), v.safeInteger(), v.minValue(0))),
    note: v.pipe(v.string(), v.trim(), v.maxLength(8_000))
  }),
  v.strictObject({ kind: v.literal('send'), chat: id, to: address, body }),
  /** Beginnt eine Unterhaltung. */
  v.strictObject({
    kind: v.literal('begin'),
    to: address,
    body,
    primary: v.exactOptional(v.literal(true)),
    listeners: v.exactOptional(v.pipe(v.array(address), v.maxLength(12)))
  }),
  /** Notstopp in allen Ordnern (`on`), oder die Inbox dieser Unterhaltung geht weiter. */
  v.strictObject({ kind: v.literal('halt'), chat: id, on: v.boolean() }),
  v.strictObject({ kind: v.literal('archive'), chat: id, on: v.boolean() }),
  v.strictObject({ kind: v.literal('order'), chat: id, order: id, action: v.picklist(inboxOrderActions) })
])
export type InboxMove = v.InferOutput<typeof inboxMove>

/** Warum etwas davon nicht ging. `recipient`: Dieser Agent nimmt nichts an. `ended`: Der Lauf, der fragte, ist zu Ende. */
export const inboxRefusals = ['missing', 'changed', 'archived', 'recipient', 'ended', 'uncertain'] as const
export type InboxRefusal = (typeof inboxRefusals)[number]
