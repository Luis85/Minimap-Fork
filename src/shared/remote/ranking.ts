/** Epics und Features vom Handy aus ordnen (remote-control/327): dieselbe Rangfolge, die der Rechner und der Autopilot nutzen. */
import * as v from 'valibot'

const key = v.pipe(v.string(), v.minLength(1), v.maxLength(200))
/** Der Stand der Konfiguration, wie das Handy ihn zuletzt sah. */
const revision = v.pipe(v.string(), v.maxLength(128))

export const remoteRanking = v.strictObject({
  /** Das Projekt (`RemoteProject`). */
  project: v.pipe(v.string(), v.uuid()),
  kind: v.picklist(['epic', 'feature']),
  id: key,
  spot: v.variant('how', [
    // `at`: ein anderes Epic, oder ein Feature desselben Epics.
    v.strictObject({ how: v.picklist(['before', 'after']), at: key }),
    v.strictObject({ how: v.literal('top') }),
    // Nimmt den letzten Schritt zurück, wenn seitdem niemand die Konfiguration änderte.
    v.strictObject({ how: v.literal('back') })
  ]),
  revision
})
export type RemoteRanking = v.InferOutput<typeof remoteRanking>

/** Warum es blieb, wie es war. `changed`: Jemand änderte inzwischen die Konfiguration des Boards. */
export const rankingRefusals = ['gone', 'changed', 'failed'] as const
export type RankingRefusal = (typeof rankingRefusals)[number]
/** Gespeichert, mit dem Stand danach. */
export const rankedReply = v.strictObject({ revision })
export const remoteRanked = v.union([rankedReply, v.object({ reason: v.picklist(rankingRefusals) })])
export type RemoteRanked = v.InferOutput<typeof remoteRanked>
