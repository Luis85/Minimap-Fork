/** Zustände und Zeiten eines Pull Requests als Wörter. */
import type { PrCheckState, PrView } from '../../../shared/pull-request-view'
import type { RemotePull } from '../../../shared/remote/pulls'
import type { RemoteText } from '../../../shared/i18n/remote'
import type { PullRequestsMessages } from '../../../shared/i18n/de/pull-requests'

type Ci = NonNullable<RemotePull['ci']>

/** Der Stand aus frisch gelesenen Prüfungen; übersprungene und abgebrochene zählen nicht als bestanden. */
export function ciOf(checks: PrView['checks']): Ci | undefined {
  const has = (state: PrCheckState): boolean => !!checks?.some((check) => check.state === state)
  if (has('failed')) return 'failed'
  if (has('running')) return 'pending'
  return has('passed') && !has('cancelled') && !has('unknown') ? 'passed' : undefined
}

interface StateWord {
  text: string
  bad?: true
}

/** Stufe, Entwurf, CI und Blocker. Was der Rechner nicht weiß, fehlt. */
export function stateWords(
  pull: Pick<RemotePull, 'stage' | 'draft' | 'number' | 'ci' | 'blocked' | 'blockers'>,
  words: PullRequestsMessages,
  { ci, blocked, blockedBy }: RemoteText['pulls']
): StateWord[] {
  return [
    ...(pull.stage ? [{ text: words.stages[pull.stage] }] : []),
    { text: pull.number === undefined ? words.unpublished : pull.draft ? words.draft : words.open },
    ...(pull.ci ? [{ text: ci[pull.ci], ...(pull.ci === 'failed' && { bad: true as const }) }] : []),
    ...(pull.blocked ? [{ text: pull.blockers.length ? blockedBy(pull.blockers.join(', ')) : blocked }] : [])
  ]
}

/** `45 s`, `2 min 30 s`, `1 h 4 min`. */
export function durationWord(ms: number): string {
  const seconds = Math.round(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const pair = (big: string, rest: number, unit: string): string => (rest ? `${big} ${rest} ${unit}` : big)
  if (minutes >= 60) return pair(`${Math.floor(minutes / 60)} h`, minutes % 60, 'min')
  return minutes ? pair(`${minutes} min`, seconds % 60, 's') : `${seconds} s`
}
