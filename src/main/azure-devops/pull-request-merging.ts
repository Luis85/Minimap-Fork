/**
 * Merge bei Azure DevOps (azure-devops/11, ADR 0052). Der Dienst nimmt ihn nur an und schließt später ab: Gemergt ist
 * der PR erst, wenn er beim Nachlesen `completed` ist. Jeder Versuch liest darum zuerst nach. Geschrieben wird nur bei
 * `succeeded`, dem fertigen probeweisen Merge; bei `queued` kann schon ein Abschluss laufen, darum geht dann nichts hinaus.
 */
import type { AzureOrigin } from '../../shared/azure-devops/origin'
import { allPassed } from '../../shared/pr-checks'
import type { PrMerging } from '../../shared/pr-remote'
import type { AzureDevOps, AzurePullRequest } from '../ports/azure-devops'
import type { AzurePullRequestWrites } from '../ports/azure-pull-request-writes'
import { readChecks } from './pull-request-checks'
import {
  accountProblem,
  belongs,
  branchOf,
  refused,
  sameOrigin,
  writeProblem,
  type Written
} from './pull-request-shape'

interface Parts {
  azure: AzureDevOps
  writes: Pick<AzurePullRequestWrites, 'complete'>
  pause: (ms: number) => Promise<unknown>
}
type Merged = Written<null>

/** So oft und in diesem Abstand liest ein Klick den Abschluss nach; so lange hält er die Sperre des Projekts. */
const TRIES = 8
const PAUSE_MS = 1500

/** Zwischen den bestätigten Branches beim bestätigten Commit. */
const confirmed = (row: AzurePullRequest, { head, branch, target }: PrMerging): boolean =>
  row.head === head && branchOf(row.source) === branch && branchOf(row.target) === target

/** Womit der PR beim Dienst schon zu Ende ist; `undefined`, solange er offen ist und nichts scheiterte. */
function outcomeOf(row: AzurePullRequest, request: PrMerging): Merged | undefined {
  if (row.status === 'completed') return confirmed(row, request) ? { value: null } : { reason: 'stale' }
  if (row.status === 'abandoned' || row.mergeStatus === 'rejectedByPolicy') return { reason: 'blocked' }
  return row.mergeStatus === 'conflicts' || row.mergeStatus === 'failure' ? { reason: 'conflict' } : undefined
}

/** Was einen offenen PR sperrt. */
function lockOf(row: AzurePullRequest, request: PrMerging): Merged | undefined {
  if (row.draft || row.labels.includes('blocked')) return { reason: 'blocked' }
  return confirmed(row, request) ? undefined : { reason: 'stale' }
}

/** Ob der probeweise oder ein angenommener Merge noch läuft. */
const running = ({ mergeStatus = 'notSet' }: AzurePullRequest): boolean => ['queued', 'notSet'].includes(mergeStatus)

export async function merge(
  { azure, writes, pause }: Parts,
  origin: AzureOrigin,
  request: PrMerging,
  signal: AbortSignal
): Promise<Merged> {
  const { number, head, base, branch, target, account, strategy } = request
  const { repository } = origin

  async function read(): Promise<Written<AzurePullRequest>> {
    const row = await azure.pullRequest(origin, number, signal)
    if ('reason' in row) return refused(row.reason)
    return belongs(row.value, origin) ? row : { reason: 'not-found-or-denied' }
  }

  /**
   * Liest nach, bis der Dienst fertig ist, solange `waiting` gilt. Scheitert ein Abruf, sagt das nichts über
   * den Merge; er endet dann, denn der nächste könnte wieder bis zur Zeitgrenze dauern.
   */
  async function settled(waiting: (row: AzurePullRequest) => boolean): Promise<Merged> {
    for (let tried = 0; tried < TRIES && !signal.aborted; tried++) {
      await pause(PAUSE_MS)
      const row = await read().catch(() => undefined)
      if (!row || 'reason' in row) break
      const outcome = outcomeOf(row.value, request)
      if (outcome) return outcome
      if (!waiting(row.value)) break
    }
    return { reason: 'merge-pending' }
  }

  /** Warum der gelesene PR jetzt nicht zu mergen ist, oder dass er es schon ist. */
  async function notReady(row: AzurePullRequest): Promise<Merged | undefined> {
    const known = row.status === 'active' ? (lockOf(row, request) ?? outcomeOf(row, request)) : outcomeOf(row, request)
    if (known) return known
    if (running(row)) return settled(running)
    return row.mergeStatus === 'succeeded' ? undefined : { reason: 'blocked' }
  }

  /** Direkt vor dem Schreiben: Beide Spitzen und das Konto sind noch die bestätigten. */
  async function moved(row: AzurePullRequest): Promise<Merged | undefined> {
    const tip = (name: string) => azure.branchTip(origin, repository, name, signal)
    const [again, source, into, problem] = await Promise.all([
      read(),
      row.fork ? { value: head } : tip(branch),
      tip(target),
      accountProblem(azure, origin, account, signal)
    ])
    if ('reason' in again) return again
    if ('reason' in source) return refused(source.reason)
    if ('reason' in into) return refused(into.reason)
    const known = await notReady(again.value)
    if (known) return known
    if (source.value !== head || into.value !== base || again.value.mergeCommit !== row.mergeCommit)
      return { reason: 'stale' }
    return problem
  }

  async function complete() {
    try {
      return await writes.complete({ connection: origin, repository, number }, { head, strategy }, signal)
    } catch {
      return { reason: 'maybe-written' as const }
    }
  }

  if (!sameOrigin(origin, request) || !account) return { reason: 'forbidden' }
  const row = await read()
  if ('reason' in row) return row
  const first = await notReady(row.value)
  if (first) return first
  const checks = await readChecks(azure, origin, repository, row.value, signal)
  if (!checks.complete || !allPassed(checks.items)) return { reason: 'blocked' }
  const late = await moved(row.value)
  if (late) return late
  const answer = await complete()
  if ('reason' in answer) return writeProblem(answer.reason)
  return outcomeOf(answer.value, request) ?? settled(() => true)
}
