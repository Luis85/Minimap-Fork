import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import { passed, withRemote, type CheckOutcome, type PrCheck, type ProjectCheck } from '../../shared/pr-checks'
import type { PrInspection, PrResult, PullRequest } from '../../shared/pull-requests'
import type { Ticket } from '../../shared/workflow/model'
import type { WorkflowRun } from '../../shared/workflows/journal'
import { readTicket } from '../../shared/workflow/markdown'
import { repetitions, type Repetition } from '../../shared/workflow/repeat-check'
import { createWorkflowRuns } from '../workflows'
import type { PrParts } from './index'
import { checkouts } from './files'

type Sources = Pick<PrParts, 'git' | 'workflows' | 'files'>
type TicketSources = Pick<PrParts, 'git' | 'files'>

function unavailable(path: string): PrCheck {
  return { path, label: '', workflow: '', required: true, state: 'unavailable' }
}

/** Das Journal des Fensters enthält auch Prüfungen seiner Arbeitskopien. */
function journal(parts: Sources, root: AbsolutePath, checkout: AbsolutePath) {
  const runs: WorkflowRun[] = []
  for (const environment of new Set([root, checkout])) {
    const listed = createWorkflowRuns(parts.workflows, environment).list()
    if ('reason' in listed) return
    runs.push(...listed.runs)
  }
  return runs
    .reverse()
    .sort((a, b) => (b.checkpoints[0]?.at ?? 0) - (a.checkpoints[0]?.at ?? 0))
    .map((run) => ({ run }))
}

function outcome(head: string, latest: Repetition | undefined, old: boolean): PrCheck['state'] {
  if (!latest) return old ? 'stale' : 'missing'
  return latest.input.head === head ? latest.outcome : 'stale'
}

function evaluate(ticket: Ticket, history: ReturnType<typeof journal>, head: string): PrCheck[] {
  const results = repetitions(ticket, history ?? [])
  const prior = new Set(
    history?.filter(({ run }) => run.review?.path === ticket.path).map(({ run }) => run.review?.index)
  )
  return ticket.criteria.flatMap<PrCheck>(({ label, plan }, index) => {
    if (plan?.reference.kind !== 'workflow') return []
    const { id, version } = plan.reference
    const latest = results.get(index)
    return [
      {
        path: ticket.path,
        label,
        workflow: id + '@' + version,
        required: plan.kind === 'critical',
        state: history ? outcome(head, latest, prior.has(index)) : 'unavailable',
        ...(latest ? { runId: latest.runId } : {})
      }
    ]
  })
}

async function readCriterionSource(parts: TicketSources, anchor: AbsolutePath, path: string) {
  const entry = path.length <= 4096 ? childEntry(ROOT_ENTRY, ...path.split('/')) : undefined
  if (!entry || !path.endsWith('.md') || !path.includes('/issues/')) return
  const read = await parts.files.readText(anchor, entry, { maxBytes: 1024 * 1024 })
  return 'text' in read ? readTicket(entry, read.text, read.version) : undefined
}

/** Bei einem fehlenden lokalen Quellbranch nie die Ticketfassung aus dem Hauptordner übernehmen. */
async function trustedCheckout(
  parts: TicketSources,
  root: AbsolutePath,
  pr: PullRequest,
  checkedOut = () => checkouts(root, parts.git)
) {
  const branches = await checkedOut()
  const checkout = pr.branch ? branches.get(pr.branch) : undefined
  if (pr.worktree && checkout !== pr.worktree) return
  return pr.local ? checkout : (checkout ?? root)
}

/**
 * Die Tickets eines PRs aus demselben Ordner wie ihre Prüfungen; `ticket` fehlt, wenn es sich dort nicht lesen lässt.
 * `checkedOut`: welcher Branch wo liegt; eine Liste sieht dafür einmal nach, nicht je Zeile (performance/18).
 */
export async function prTickets(
  parts: TicketSources,
  root: AbsolutePath,
  pr: PullRequest,
  paths: readonly string[],
  checkedOut?: () => ReturnType<typeof checkouts>
) {
  const anchor = paths.length ? await trustedCheckout(parts, root, pr, checkedOut) : undefined
  return Promise.all(
    paths.map(async (path) => ({ path, ticket: anchor && (await readCriterionSource(parts, anchor, path)) }))
  )
}

/** Wo sein Branch ausgecheckt ist. */
async function checkoutOf(parts: Pick<PrParts, 'git'>, environment: AbsolutePath, { branch }: PullRequest) {
  const checkout = branch ? (await checkouts(environment, parts.git)).get(branch) : undefined
  return checkout ? { checkout } : {}
}

/** Was ein Lauf eines Checks ergab; ohne die Erweiterung oder den Lauf `missing`. */
async function checkOutcomeOf(
  parts: Pick<PrParts, 'git' | 'projectChecks'>,
  environment: AbsolutePath,
  pr: PullRequest,
  run: string
): Promise<{ value: CheckOutcome } | { reason: 'missing' }> {
  const provider = parts.projectChecks?.()
  const read = await provider?.outcome({ environment, run, ...(await checkoutOf(parts, environment, pr)) })
  return read && 'value' in read ? read : { reason: 'missing' }
}

/** Die Checks des Projekts für diesen Stand; ohne die Erweiterung keine. `base` ist die Spitze des Ziel-Branches. */
export async function projectChecksOf(
  parts: Pick<PrParts, 'git' | 'projectChecks'>,
  environment: AbsolutePath,
  pr: PullRequest,
  { head, base }: { head: string; base: string | null }
): Promise<ProjectCheck[] | undefined> {
  const provider = parts.projectChecks?.()
  if (!provider) return undefined
  const read = await provider.standing({
    ...{ environment, head, base: pr.base, baseHead: base },
    ...(await checkoutOf(parts, environment, pr)),
    ...(pr.platform && { number: String(pr.platform.number) }),
    ...(pr.local && { pull: pr.id })
  })
  return 'value' in read ? read.value : [unknown]
}

/** Antwortet die Erweiterung nicht, ist auch keine Pflicht erfüllt. */
const unknown: ProjectCheck = { name: '', title: '', required: true, state: 'unavailable' }

/** Führt etwas an einem Pull Request aus, oder nennt, warum es ihn hier nicht gibt. */
type OnPull = <T>(
  root: AbsolutePath,
  id: string,
  work: (pr: PullRequest) => Promise<PrResult<T>>
) => Promise<PrResult<T>>

/** Was Fenster und Handy über die Checks des Projekts an einem Pull Request lesen (checks/06). */
export const projectCheckReads = (parts: Pick<PrParts, 'git' | 'projectChecks'>, onPull: OnPull) => ({
  /** Nur der Stand der Projekt-Checks, ohne die Plattform zu fragen; `at` nennt, was das Fenster zeigt. */
  projectChecks: (root: AbsolutePath, id: string, at: { head: string; base: string }) =>
    onPull<ProjectCheck[]>(root, id, async (pr) => ({ value: (await projectChecksOf(parts, root, pr, at)) ?? [] })),
  /** Was ein Lauf eines Checks ergab, mit Ausgabe. */
  checkOutcome: (root: AbsolutePath, id: string, run: string) =>
    onPull<CheckOutcome>(root, id, (pr) => checkOutcomeOf(parts, root, pr, run))
})

type PlatformState = Pick<PrInspection, 'head' | 'checks' | 'checksPassed'>

/**
 * Ob Prüfungen aus Tickets und Pflicht-Checks des Projekts für diesen Stand bestanden sind. `platform` wird nur gefragt,
 * wenn eine Pflicht woanders läuft.
 */
export async function allowed(
  parts: Sources & Pick<PrParts, 'projectChecks'>,
  root: AbsolutePath,
  pr: PullRequest,
  at: { head: string; base: string },
  platform: { inspect(root: AbsolutePath, pr: PullRequest): Promise<PrResult<PlatformState>> }
): Promise<boolean> {
  if (!passed(await prChecks(parts, root, pr, at.head))) return false
  const checks = (await projectChecksOf(parts, root, pr, at)) ?? []
  if (!checks.some(({ required, remote }) => required && remote !== undefined)) return passed(checks)
  const read = await platform.inspect(root, pr)
  if ('reason' in read || read.value.head !== at.head) return false
  const seen = read.value
  return passed(withRemote(checks, seen.checks, seen.checksPassed !== undefined))
}

export async function prChecks(parts: Sources, root: AbsolutePath, pr: PullRequest, head: string): Promise<PrCheck[]> {
  if (!pr.tickets.length) return []
  const anchor = await trustedCheckout(parts, root, pr)
  if (!anchor) return pr.tickets.map(unavailable)
  const history = journal(parts, root, anchor)
  const checks: PrCheck[] = []
  for (const path of new Set(pr.tickets)) {
    const ticket = await readCriterionSource(parts, anchor, path)
    if (!ticket) checks.push(unavailable(path))
    else checks.push(...evaluate(ticket, history, head))
  }
  return checks
}
