/** Zustände und Zeiten eines Pull Requests als Wörter. */
import type { PrCheckState, PrView } from '../../../../shared/pull-request-view'
import { prReference } from '../../../../shared/pr-platform'
import type { RemotePull } from '../../../../shared/remote/pulls'
import type { RemoteText } from '../../../../shared/i18n/remote'
import type { PullRequestsMessages } from '../../../../shared/i18n/de/pull-requests'
import { m } from '../../composables/use-i18n'
import type { PullTab } from '../route'
import { checkLooks, type StateLook } from '../state-looks'

type Ci = NonNullable<RemotePull['ci']>

/** Der Stand aus frisch gelesenen Prüfungen; übersprungene und abgebrochene zählen nicht als bestanden. */
export function ciOf(checks: PrView['checks']): Ci | undefined {
  const has = (state: PrCheckState): boolean => !!checks?.some((check) => check.state === state)
  if (has('failed')) return 'failed'
  if (has('running')) return 'pending'
  return has('passed') && !has('cancelled') && !has('unknown') ? 'passed' : undefined
}

/** Was schiefging, zuerst; dann, was noch läuft. Darin bleibt die Reihenfolge der Plattform. */
const checkOrder: readonly PrCheckState[] = ['failed', 'running', 'cancelled', 'unknown', 'passed', 'skipped']
export const inUrgency = (checks: NonNullable<PrView['checks']>): NonNullable<PrView['checks']> =>
  checks.toSorted((a, b) => checkOrder.indexOf(a.state) - checkOrder.indexOf(b.state))

/** Die Namen der fehlgeschlagenen Prüfungen. */
export const failedNames = (checks: PrView['checks']): string[] =>
  (checks ?? []).filter(({ state }) => state === 'failed').map(({ name }) => name)

/** Die Nummer, wie die Plattform sie schreibt; fehlt, solange der PR nur auf dem Rechner liegt. */
export const pullNumber = ({ number, platform = 'github' }: Pick<RemotePull, 'number' | 'platform'>) =>
  number === undefined ? undefined : prReference({ kind: platform, number })

/** Was von der Plattform fehlt, nach seinem Reiter. */
export const missingParts = ({
  files,
  checks,
  comments
}: Pick<PrView, 'files' | 'checks'> & { comments?: unknown }) => [
  ...(files ? [] : (['changes'] as const)),
  ...(checks ? [] : (['checks'] as const)),
  ...(comments ? [] : (['discussion'] as const))
]

type Pull = Pick<RemotePull, 'draft' | 'done' | 'number' | 'ci' | 'damage'>

/** Trotz dieser Angabe zur Akte ist ihr Inhalt gelesen. */
const readable: readonly Pull['damage'][] = [undefined, 'unsavable', 'copies']

/** Wo er steht. `unknown`: Seine Akte ließ sich nicht lesen, und eine Nummer hat er nicht. */
export type PullStatus = 'open' | 'draft' | 'unpublished' | 'merged' | 'closed' | 'unknown'
export function pullStatus({
  number,
  draft,
  done,
  damage
}: Pick<Pull, 'number' | 'draft' | 'done' | 'damage'>): PullStatus {
  if (done) return done
  if (number !== undefined) return draft ? 'draft' : 'open'
  return readable.includes(damage) ? 'unpublished' : 'unknown'
}

/** Was an seiner Akte nicht stimmt. */
export function damageWord(
  { damage }: Pick<Pull, 'damage'>,
  { damage: words }: PullRequestsMessages
): string | undefined {
  if (!damage) return undefined
  return { unsavable: words, unread: words, 'newer-version': words.newer, copies: words.copies }[damage].short
}

/** Zeichen und Farbe aller Prüfungen zusammen, in der Liste und im geöffneten. */
export const ciLook = (ci: Ci): StateLook => checkLooks[ci === 'pending' ? 'running' : ci]

/** Schaden an der Akte und CI für den Kopf des geöffneten. Was der Rechner nicht weiß, fehlt. */
export function stateWords(
  pull: Pick<Pull, 'ci' | 'damage'>,
  words: PullRequestsMessages,
  ci: RemoteText['pulls']['ci']
) {
  const damage = damageWord(pull, words)
  return [
    ...(damage ? [{ text: damage, look: checkLooks.failed }] : []),
    ...(pull.ci ? [{ text: ci[pull.ci], look: ciLook(pull.ci) }] : [])
  ]
}

/** Wie ein Reiter des Pull Requests heißt. */
export const pullTabWord = (tab: PullTab, words: PullRequestsMessages): string =>
  tab === 'checks' ? words.checks : words.tabs[tab]

/** `45 s`, `2 min 30 s`, `1 h 4 min`: genauer als `formatDuration` der Kosten, das ab einer Minute die Sekunden weglässt. */
export function durationWord(ms: number): string {
  const units = m().costs.duration
  const seconds = Math.round(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  if (minutes >= 60) return units.hours(Math.floor(minutes / 60), minutes % 60)
  if (!minutes) return units.seconds(seconds)
  return seconds % 60 ? `${units.minutes(minutes)} ${units.seconds(seconds % 60)}` : units.minutes(minutes)
}
