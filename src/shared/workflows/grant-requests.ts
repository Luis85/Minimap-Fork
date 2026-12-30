/**
 * Die Bitte eines Agenten um die Freigabe einer Fassung (checks/11): was gespeichert ist, was der Mensch davon sieht und
 * was der Agent erfährt. Eine Bitte erteilt nichts; das tut allein der Mensch, mit `seen` für genau das, was er sah. Rein.
 */
import * as v from 'valibot'
import { effectPlanSchema } from './effects'

/** So viele offene Bitten hat ein Agent je Umgebung höchstens. */
export const MOST_REQUESTS = 5
export const REASON_LENGTH = 500
const text = v.pipe(v.string(), v.nonEmpty())
const permission = effectPlanSchema.entries.permissions.item.entries

/** `expired`: Die Fassung gibt es nicht mehr, oder sie braucht jetzt andere Rechte, als hier läuft. */
export const REQUEST_STATES = ['open', 'granted', 'declined', 'expired'] as const
export type RequestState = (typeof REQUEST_STATES)[number]

/** Ein Recht des Wirkungsplans, wie im Startdialog, mit dem Workflow und den Namen der Schritte. */
const requestedRight = v.object({
  workflow: v.string(),
  steps: v.array(v.string()),
  right: permission.right,
  target: v.string(),
  level: permission.level,
  provider: permission.provider
})

/**
 * Eine Datei hinter der Fassung, die der Mensch so noch nicht freigab. Ohne `before` ist sie neu. `withheld`: Sie enthält,
 * was wie ein Geheimnis aussieht, und kommt ohne Inhalt. `cut`: Das Ende fehlt.
 */
const changedSource = v.object({
  path: v.string(),
  before: v.optional(v.string()),
  after: v.optional(v.string()),
  withheld: v.optional(v.literal(true)),
  cut: v.optional(v.literal(true))
})

/** Eine offene Bitte vor der Entscheidung. */
export const grantRequestSchema = v.object({
  id: text,
  workflow: v.object({ id: text, version: text, file: text }),
  name: v.string(),
  /** Unter diesen Namen kennt Minimap, wer bittet; der erste nannte den Grund. */
  askers: v.array(v.string()),
  reason: v.string(),
  askedAt: v.number(),
  rights: v.array(requestedRight),
  sources: v.array(changedSource),
  /** Wann der Mensch zuletzt eine Fassung dieses Workflows freigab, deren Dateien hier zum Vergleich stehen. */
  approvedAt: v.optional(v.number()),
  /** Steht für alles darüber; nur mit genau diesem Wert lässt sich entscheiden. */
  seen: text
})
export type GrantRequest = v.InferOutput<typeof grantRequestSchema>
export type ChangedSource = GrantRequest['sources'][number]

const requestDecision = v.picklist(['grant', 'decline'])
/** Was der Mensch entscheidet, am Fenster wie am gekoppelten Gerät. */
export const decidedRequest = { request: text, seen: text, decision: requestDecision }
export type DecidedRequest = v.InferOutput<v.StrictObjectSchema<typeof decidedRequest, undefined>>

/** Ob der ganze Inhalt da steht; sonst entscheidet der Mensch nur am Rechner, wo er die Dateien öffnen kann. */
export const fullyShown = ({ sources }: Pick<GrantRequest, 'sources'>) =>
  sources.every(({ withheld, cut }) => !withheld && !cut)
