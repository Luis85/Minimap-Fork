/** Was zwischen einem lokalen PR und seiner Plattform hin- und hergeht: koppeln, kommentieren, Beschreibung übertragen. */
import * as v from 'valibot'

const number = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const short = v.pipe(v.string(), v.nonEmpty(), v.maxLength(512))
const description = v.pipe(v.string(), v.maxLength(65536))
const target = { repository: short, number }
const version = {
  ...target,
  login: short,
  /** Die Kennung des Kontos, wo `login` nur ein Anzeigename ist (Azure DevOps); GitHub nennt keine. */
  account: v.exactOptional(short),
  head: short
}

export const prDiscussionSchema = v.object({
  ...version,
  description,
  threads: v.array(v.object({ id: number, title: short }))
})
export type PrDiscussion = v.InferOutput<typeof prDiscussionSchema>

export const prRemoteSchema = v.union([
  v.object({ op: v.literal('pair'), ...target, head: short, base: short }),
  v.object({ op: v.literal('unpair'), ...target }),
  v.object({
    op: v.literal('comment'),
    ...version,
    body: v.pipe(v.string(), v.nonEmpty(), v.maxLength(10000)),
    reply: v.nullable(number)
  }),
  v.object({ op: v.picklist(['pull', 'push']), ...version, previous: description, local: description })
])
export type PrRemote = v.InferOutput<typeof prRemoteSchema>
export type PrPairing = Extract<PrRemote, { op: 'pair' }>
export type PrInteraction = Exclude<PrRemote, { op: 'pair' | 'unpair' }>

/** Ob die Anfrage bei der Plattform schreibt: Bleibt dann die Antwort aus, ist der Ausgang unbekannt. */
export const writesRemote = ({ op }: PrRemote): boolean => op === 'comment' || op === 'push'

/**
 * Ob ein zweiter Versuch zuerst nachsieht, was schon ankam: nur, wo die Anfrage die Kennung des Kontos nennt (Azure
 * DevOps, ADR 0052). Nur dann darf nach einem Schreiben `maybe-written` stehen, denn dessen Text verspricht es.
 */
export const checksBeforeResend = (request: PrRemote): boolean =>
  writesRemote(request) && 'account' in request && request.account !== undefined
