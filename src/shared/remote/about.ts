/**
 * Was das Blatt hinter dem Kontextknopf über einen Chat sagt (remote-control/221): Kontingent seines Kontos, Verbrauch,
 * womit und wo er arbeitet. Der belegte Kontext steht schon in `RemoteView`. Was niemand gemeldet hat, fehlt. Weder
 * Pfade noch Konten stehen darin.
 */
import * as v from 'valibot'
import { quotaWindow } from '../provider-quota'
import { chatLink, type LinkRef } from '../sessions/chat-links'
import { remoteItems } from './index'

const amount = v.pipe(v.number(), v.minValue(0))
const remoteUsage = v.object({
  /** So viele Aufträge bekam der Chat selbst; der geerbte Verlauf eines Zweigs zählt nicht. */
  runs: amount,
  inputTokens: v.optional(amount),
  outputTokens: v.optional(amount),
  /** Nur, was der Anbieter meldete, nie geschätzt. */
  costUSD: v.optional(amount),
  ms: v.optional(amount)
})
export type RemoteUsage = v.InferOutput<typeof remoteUsage>

export const remoteAbout = v.object({
  /** Die zuletzt gemeldeten Zeitfenster des Kontos, mit dem der Chat läuft; leer, wo es keine gibt. */
  quota: v.array(quotaWindow),
  /** Das Konto ist am Limit; `until`, wenn der Anbieter den Zeitpunkt nennt. */
  limit: v.optional(v.object({ until: v.optional(v.number()) })),
  usage: v.optional(remoteUsage),
  model: v.optional(v.string()),
  effort: v.optional(v.string()),
  profile: v.optional(v.picklist(['read-only', 'approval', 'workspace', 'full'])),
  /** Mit Freigabe auch für Befehle; auf dem Handy heißt das „Erst fragen“. */
  asksFirst: v.optional(v.literal(true)),
  project: v.string(),
  branch: v.optional(v.string()),
  folder: v.optional(v.picklist(['main', 'worktree'])),
  /** Womit er verknüpft ist (remote-control/238); fehlt, wo es keine Verknüpfungen gibt oder sie nicht zu lesen sind. */
  links: v.optional(v.array(chatLink))
})
export type RemoteAbout = v.InferOutput<typeof remoteAbout>

/** Ein Ticket, Feature oder Epic zum Lesen, das der Chat verknüpft hat. */
export const remoteLinked = v.object({ title: v.string(), text: v.string() })
export type RemoteLinked = v.InferOutput<typeof remoteLinked>

export const linkedPath = (session: string, { kind, id }: LinkRef): string =>
  `${remoteItems.linked}${session}/${kind}/${encodeURIComponent(id)}`
