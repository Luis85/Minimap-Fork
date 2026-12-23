/**
 * Aus dem vorigen und dem neu gelesenen Stand der Pull Requests werden Ereignisse (workflows/71, ADR 0050), ohne Uhr und
 * Ablage. Ohne vorigen Stand meldet der Vergleich nichts, er merkt sich nur. Ein geschlossener Pull Request wird ein
 * letztes Mal verglichen und fällt dann heraus; einer aus einem Fork kommt nie hinein.
 */
import * as v from 'valibot'
import { branchName, commitHash } from '../../shared/git/checkout-ids'
import { CHECK_RESULTS, labelName, pullRequestNumber, REVIEW_VERDICTS } from '../../shared/pull-request-watch'
import type { PullsRead, WatchedPull } from '../ports/pull-request-watch'

const stored = v.object({
  branch: branchName,
  base: branchName,
  commit: commitHash,
  draft: v.boolean(),
  labels: v.array(labelName),
  checks: v.nullable(v.picklist(['running', ...CHECK_RESULTS])),
  reviews: v.array(v.string())
})
type Stored = v.InferOutput<typeof stored>

/** `null`: Der Pull Request ist bekannt, sein Stand nicht lesbar. Er gilt dann nicht als neu. */
const stateSchema = v.object({
  repository: v.pipe(v.string(), v.nonEmpty()),
  at: v.number(),
  highest: v.pipe(v.number(), v.safeInteger(), v.minValue(0)),
  pulls: v.record(v.pipe(v.string(), v.regex(/^[1-9][0-9]*$/)), v.fallback(v.nullable(stored), null))
})
export type WatchedState = v.InferOutput<typeof stateSchema>

interface PullIds {
  number: v.InferOutput<typeof pullRequestNumber>
  branch: WatchedPull['branch']
  base: WatchedPull['base']
  commit: WatchedPull['commit']
}
export type PullChange =
  | { kind: 'opened' | 'ready-for-review' | 'merged'; pull: PullIds }
  | { kind: 'label-added'; pull: PullIds; label: WatchedPull['labels'][number] }
  | { kind: 'checks-finished'; pull: PullIds; result: (typeof CHECK_RESULTS)[number] }
  | { kind: 'review-submitted'; pull: PullIds; verdict: (typeof REVIEW_VERDICTS)[number] }

/** Der gespeicherte Stand; ein unlesbarer zählt als keiner. */
export function readWatchedState(value: unknown): WatchedState | undefined {
  const parsed = v.safeParse(stateSchema, value)
  return parsed.success ? parsed.output : undefined
}

function remembered({ branch, base, commit, draft, labels, checks, reviews }: WatchedPull): Stored {
  return { branch, base, commit, draft, labels, checks, reviews: reviews.map(({ id }) => id) }
}

/** Was sich an einem Pull Request geändert hat; ohne `before` ist er neu. */
function changesOf(before: Stored | undefined, now: WatchedPull): PullChange[] {
  const { branch, base, commit, checks } = now
  const pull = { number: v.parse(pullRequestNumber, String(now.number)), branch, base, commit }
  const changes: PullChange[] = []
  if (!before) changes.push({ kind: 'opened', pull })
  if (!now.draft && (before?.draft ?? true)) changes.push({ kind: 'ready-for-review', pull })
  for (const label of now.labels)
    if (!before?.labels.includes(label)) changes.push({ kind: 'label-added', pull, label })
  const same = before?.commit === commit && before.checks === checks
  if (checks && checks !== 'running' && !same) changes.push({ kind: 'checks-finished', pull, result: checks })
  for (const { id, verdict } of now.reviews)
    if (verdict && !before?.reviews.includes(id)) changes.push({ kind: 'review-submitted', pull, verdict })
  if (now.merged) changes.push({ kind: 'merged', pull })
  return changes
}

function changesSince(previous: WatchedState, now: WatchedPull): PullChange[] {
  const before = previous.pulls[now.number]
  if (before) return changesOf(before, now)
  if (now.number > previous.highest) return changesOf(undefined, now)
  // Bekannt, aber nicht lesbar: Sicher ist nur, dass er offen war. Unbekannt und älter: wieder geöffnet, nichts gilt als neu.
  return before === null ? changesOf(remembered(now), now) : []
}

export function comparePulls(previous: WatchedState | undefined, read: PullsRead, at: number) {
  const { repository, highest } = read
  const known = previous?.repository === repository ? previous : undefined
  const own = read.pulls.filter(({ fork }) => !fork).sort((a, b) => a.number - b.number)
  const pulls = Object.fromEntries(own.filter(({ open }) => open).map((now) => [String(now.number), remembered(now)]))
  const state: WatchedState = { repository, at, highest: Math.max(highest, known?.highest ?? 0), pulls }
  return { state, changes: known ? own.flatMap((now) => changesSince(known, now)) : [] }
}
