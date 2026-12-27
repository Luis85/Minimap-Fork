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

interface StateWord {
  text: string
  /** Nur die CI und eine beschädigte Akte haben Farbe und Zeichen. */
  look?: StateLook
}

type Pull = Pick<RemotePull, 'stage' | 'draft' | 'number' | 'ci' | 'blocked' | 'blockers' | 'damage'>

/** Trotz dieser Angabe zur Akte ist ihr Inhalt gelesen. */
const readable: readonly Pull['damage'][] = [undefined, 'unsavable', 'copies']

/** Entwurf oder offen. Von einer Akte, die sich nicht lesen ließ, weiß der Rechner es nicht. */
function publishedWord({ number, draft, damage }: Pull, words: PullRequestsMessages): StateWord[] {
  if (number !== undefined) return [{ text: draft ? words.draft : words.open }]
  return readable.includes(damage) ? [{ text: words.unpublished }] : []
}

function damageWord({ damage }: Pull, { damage: words }: PullRequestsMessages): StateWord[] {
  if (!damage) return []
  const { short } = { unsavable: words, unread: words, 'newer-version': words.newer, copies: words.copies }[damage]
  return [{ text: short, look: checkLooks.failed }]
}

/** Schaden an der Akte, Stufe, Entwurf, CI und Blocker. Was der Rechner nicht weiß, fehlt. */
export function stateWords(
  pull: Pull,
  words: PullRequestsMessages,
  { ci, blocked, blockedBy }: RemoteText['pulls']
): StateWord[] {
  return [
    ...damageWord(pull, words),
    ...(pull.stage ? [{ text: words.stages[pull.stage] }] : []),
    ...publishedWord(pull, words),
    ...(pull.ci ? [{ text: ci[pull.ci], look: checkLooks[pull.ci === 'pending' ? 'running' : pull.ci] }] : []),
    ...(pull.blocked ? [{ text: pull.blockers.length ? blockedBy(pull.blockers.join(', ')) : blocked }] : [])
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
