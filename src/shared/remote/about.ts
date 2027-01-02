/**
 * Was das Blatt hinter dem Kontextknopf über einen Chat sagt (remote-control/221): Kontingent seines Kontos, Verbrauch,
 * womit und wo er arbeitet. Der belegte Kontext steht schon in `RemoteView`. Was niemand gemeldet hat, fehlt. Weder
 * Pfade noch Konten stehen darin.
 */
import * as v from 'valibot'
import { quotaWindow } from '../provider-quota'
import { chatLink, type LinkRef } from '../sessions/chat-links'
import { remoteItems } from './index'
import { remotePageRow } from './page-row'
import { remotePull } from './pulls'

const amount = v.pipe(v.number(), v.minValue(0))
const remoteUsage = v.object({
  /** So viele Aufträge bekam der Chat selbst; der geerbte Verlauf eines Zweigs zählt nicht. */
  runs: amount,
  /** Samt dem Zwischenspeicher, soweit der Anbieter ihn meldet. */
  inputTokens: v.optional(amount),
  /** So viele davon kamen aus dem Zwischenspeicher; fehlt, wo es niemand meldete. */
  cachedTokens: v.optional(amount),
  /** Bei manchen Aufträgen fehlt der Zwischenspeicher (remote-control/257): Die eingehenden waren mehr. */
  partial: v.optional(v.literal(true)),
  outputTokens: v.optional(amount),
  /** Nur, was der Anbieter meldete, nie geschätzt. */
  costUSD: v.optional(amount),
  ms: v.optional(amount)
})
export type RemoteUsage = v.InferOutput<typeof remoteUsage>

/** Was der Chat selbst getan hat (remote-control/242): nur Zahlen, keine Befehle, Pfade oder Eingaben. */
const remoteActivity = v.object({
  /** Jeder Aufruf einmal, je Art. */
  tools: v.object({ command: amount, file: amount, read: amount, other: amount }),
  /** Davon gescheitert oder abgelehnt. */
  failed: amount,
  /** Chats, die sein Agent begonnen hat. */
  begun: amount,
  /** Bitten um Erlaubnis, die ein Mensch zu sehen bekam. */
  approvals: amount,
  compactions: amount,
  /** Aufträge, die Minimap statt eines Menschen schickte. */
  wakes: amount
})
export type RemoteActivity = v.InferOutput<typeof remoteActivity>

export const remoteAbout = v.object({
  /** Die zuletzt gemeldeten Zeitfenster des Kontos, mit dem der Chat läuft; leer, wo es keine gibt. */
  quota: v.array(quotaWindow),
  /** Das Konto ist am Limit; `until`, wenn der Anbieter den Zeitpunkt nennt. */
  limit: v.optional(v.object({ until: v.optional(v.number()) })),
  usage: v.optional(remoteUsage),
  activity: v.optional(remoteActivity),
  model: v.optional(v.string()),
  effort: v.optional(v.string()),
  profile: v.optional(v.picklist(['read-only', 'approval', 'workspace', 'full'])),
  /** Mit Freigabe auch für Befehle; auf dem Handy heißt das „Erst fragen“. */
  asksFirst: v.optional(v.literal(true)),
  project: v.string(),
  /** Das Projekt ist am Rechner gerade zu; Verknüpfungen nennt er dann nicht. */
  closed: v.optional(v.literal(true)),
  branch: v.optional(v.string()),
  folder: v.optional(v.picklist(['main', 'worktree'])),
  /** Der Name seines Worktrees, nie der Pfad. */
  worktree: v.optional(v.string()),
  /** Der Arbeitsstand dazu (remote-control/237); leer, wo es keinen gibt, und ohne Angabe, wo es niemand weiß. */
  work: v.optional(v.object({ pull: v.optional(remotePull), state: v.optional(v.picklist(['merged', 'closed'])) })),
  /** Womit er verknüpft ist (remote-control/238); fehlt, wo es keine Verknüpfungen gibt oder sie nicht zu lesen sind. */
  links: v.optional(v.array(chatLink)),
  /** Was sein Agent angelegt hat (remote-control/255), die zuletzt geänderten zuerst. */
  pages: v.optional(v.array(remotePageRow))
})
export type RemoteAbout = v.InferOutput<typeof remoteAbout>

/** Ein Ticket, Feature oder Epic zum Lesen, das der Chat verknüpft hat. */
export const remoteLinked = v.object({
  title: v.string(),
  text: v.string(),
  /** Die Chats, die damit verknüpft sind (remote-control/274), soweit das Handy sie kennt. */
  sessions: v.optional(v.array(v.string()))
})
export type RemoteLinked = v.InferOutput<typeof remoteLinked>

export const linkedPath = (session: string, { kind, id }: LinkRef): string =>
  `${remoteItems.linked}${session}/${kind}/${encodeURIComponent(id)}`

/** Ein Ziel der Sessions eines Agenten (remote-control/536). `session`: eine, die es trägt; über sie liest das Handy es. */
const remoteAgentLink = v.object({ ...v.omit(chatLink, ['by', 'was']).entries, session: v.string() })
export type RemoteAgentLink = v.InferOutput<typeof remoteAgentLink>
export const remoteAgentLinks = v.object({ links: v.array(remoteAgentLink) })
export type RemoteAgentLinks = v.InferOutput<typeof remoteAgentLinks>

/** `address`: wie die Inbox den Agenten nennt, etwa `agent:design`. */
export const agentLinksPath = (project: string, address: string): string =>
  `${remoteItems.agentLinks}${project}/${encodeURIComponent(address)}`
