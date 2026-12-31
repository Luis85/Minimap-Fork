/**
 * Die Fähigkeiten `pull-request-view` (remote-control/12), offene Pull Requests zum Lesen, und `pull-request-handover`
 * (remote-control/23). Die Liste kommt aus dem Stand auf dem Rechner; ins Netz gehen nur `read`, `refresh`, `hand` und
 * `asked`.
 */
import { agentView } from '../../../ports/data-folder'
import type { ImplOf } from '../../../../shared/capabilities'
import type { AbsolutePath } from '../../../../shared/brands'
import { githubOf } from '../../../../shared/pr-platform'
import { handoverOf, mayHandOver } from '../../../../shared/pull-request-handover'
import {
  onlyLocal,
  type PrInspection,
  type PrReason,
  type PrResult,
  type PullRequest
} from '../../../../shared/pull-requests'
import {
  checkouts,
  glanceOf,
  isRecorded,
  isSettled,
  lastDone,
  MAX_TICKETS,
  prTickets,
  questionIn,
  viewOf,
  type createPullRequests,
  type PrParts
} from '../../../pull-requests'
import { untilAborted } from '../../../../shared/util/until-aborted'
import { featureIdsOf } from '../../../../shared/pull-request-features'
import { workflowConfigOf } from '../../../workflow'
import type { WorkflowConfig } from '../../../../shared/workflow/model'
import type { PackageSources } from '../../routes/package-sources'

/** Zu so vielen Checks geht die Ausgabe mit. */
const MAX_OUTCOMES = 20
type Service = Pick<
  ReturnType<typeof createPullRequests>,
  | 'readingFor'
  | 'refresh'
  | 'syncProblem'
  | 'fetched'
  | 'isGone'
  | 'ticketsAt'
  | 'featuresAt'
  | 'handOver'
  | 'checkOutcome'
>
type Parts = Pick<PrParts, 'git' | 'files'> &
  Pick<PackageSources, 'boardConfig'> & { workContexts: Pick<PrParts['workContexts'], 'projectId'> }

/** Was die Zeilen einer Liste teilen. */
interface Shared {
  sight(): ReturnType<Parts['git']['view']>
  checkedOut(): ReturnType<typeof checkouts>
}

type Shut = { reason: 'outside-scope' }

/** Was für ein Gerät zu ist, fehlt überall, auch im Fenster. */
const viewer = { kind: 'device' } as const

const refusal = (reason: PrReason | 'outside-scope') =>
  ({ reason: reason === 'busy' ? 'busy' : 'unavailable' }) as const
const only = (id: string) => (items: readonly PullRequest[]) => items.filter((pr) => pr.id === id)
/** So viele erledigte nennt eine Seite. */
const PAST = 30
/** So lange wartet die erste Ansicht auf den Vergleich in Git. */
const COMPARE_MS = 500

export function pullRequestViews(
  parts: Parts,
  service: Service
): { view: ImplOf<'pull-request-view', 'main'>; handover: ImplOf<'pull-request-handover', 'main'> } {
  const files = agentView(parts.files, viewer)
  /** Die Läufe hinter den Checks des Projekts; was sich nicht lesen lässt, fehlt. */
  async function outcomesOf(root: AbsolutePath, id: string, inspection: PrInspection | undefined) {
    const runs = (inspection?.projectChecks ?? []).flatMap(({ run }) => run ?? []).slice(0, MAX_OUTCOMES)
    const read = await Promise.all(runs.map(async (run) => [run, await service.checkOutcome(root, id, run)] as const))
    return new Map(read.flatMap(([run, answer]) => ('value' in answer ? [[run, answer.value] as const] : [])))
  }
  const reading = (root: AbsolutePath) => service.readingFor(root, viewer)
  /**
   * Wie sie gerade in den Dateien der Arbeitskopie seines Branches stehen, auch ohne Commit. Ist er nicht ausgecheckt,
   * an der Spitze des Branches auf dem Rechner, sonst am Commit auf GitHub (remote-control/531). `glance`: ohne auf
   * GitHub zu warten. `sight` und `checkedOut`: die Sicht und welcher Branch wo liegt; eine Liste nimmt für alle Zeilen
   * dieselben. `only`: nur dieses, wenn es verknüpft ist. Leer ist die Antwort auch, solange Git noch liest.
   */
  async function ticketsOf(
    root: AbsolutePath,
    project: string,
    pr: PullRequest,
    {
      glance = false,
      only,
      sight = () => parts.git.view(root, viewer),
      checkedOut = () => checkouts(root, parts.git)
    }: Partial<Shared> & { glance?: boolean | undefined; only?: string } = {}
  ) {
    const recorded = isRecorded(pr)
    // Ein Branch auf dem Rechner kann zufällig heißen wie der eines Forks.
    const checkout = pr.branch && (recorded || !pr.platform?.fork) ? (await checkedOut()).get(pr.branch) : undefined
    // Liegt die Akte in einer anderen Arbeitskopie, ist unklar, welche gilt.
    const mine = !!checkout && (!pr.worktree || pr.worktree === checkout)
    const wanted = (path: string) => only === undefined || path === only
    const inFiles = (paths: readonly string[]) =>
      prTickets({ ...parts, files }, root, pr, paths.filter(wanted).slice(0, MAX_TICKETS), checkedOut)
    if (mine && recorded) return inFiles(pr.tickets)
    const known = await service.ticketsAt(root, project, pr, glance)
    if (known === 'late') return []
    // Liegt der Branch auf dem Rechner, sagt der Hauptordner nichts über ihn.
    if (!known?.length) return pr.commit && !mine ? [] : inFiles(pr.tickets)
    const seen = await sight()
    if (!seen) return []
    const shut = await Promise.all(known.map(({ path }) => seen.shutEntry(path)))
    const open = known.filter(({ path }, index) => !shut[index] && wanted(path))
    // Ohne Akte auf dem Rechner sagt GitHub, welche es sind; ihr Stand kommt trotzdem aus der Arbeitskopie.
    return mine ? inFiles(open.map(({ path }) => path)) : open
  }
  /** Die Zeile eines offenen, mit seinen Features: aus der Akte auf dem Rechner, sonst aus der auf GitHub, sonst aus den Tickets. */
  async function openRow(
    root: AbsolutePath,
    project: string,
    pr: PullRequest,
    { config, ...shared }: Shared & { config: WorkflowConfig }
  ) {
    const tickets = await ticketsOf(root, project, pr, { glance: true, ...shared })
    const named = pr.features ?? service.featuresAt(project, pr)
    const own = {
      ...(named && { features: named }),
      tickets: tickets.length ? tickets.map(({ path }) => path) : pr.tickets
    }
    const features = featureIdsOf(own, config.root)
    return { ...glanceOf(pr, tickets, config), ...(features.length && { features }) }
  }
  /** Der Pull Request `id` im Stand auf dem Rechner. */
  async function pick(
    root: AbsolutePath,
    id: string
  ): Promise<{ project: string; pr: PullRequest } | { reason: 'busy' | 'unavailable' | 'missing' }> {
    const [project, listed] = await Promise.all([parts.workContexts.projectId(root), reading(root).list(only(id))])
    if (!('value' in project)) return refusal('unavailable')
    if ('reason' in listed) return refusal(listed.reason)
    const [pr] = listed.value.items
    return pr ? { project: project.value, pr } : { reason: 'missing' }
  }
  const inspectLocally = (root: AbsolutePath, id: string, signal: AbortSignal) =>
    reading(root).inspect(id, true, signal)
  /**
   * Für die erste Ansicht: Bei sehr vielen Dateien dauert der Vergleich Sekunden, Beschreibung und Tickets sollen nicht
   * darauf warten (remote-control/373). Er kommt dann mit dem vollen Stand; ohne Plattform gibt es keinen zweiten.
   */
  const inspectQuickly = (root: AbsolutePath, { id, platform }: PullRequest, signal: AbortSignal) => {
    const read = inspectLocally(root, id, signal)
    return platform ? untilAborted(read, AbortSignal.timeout(COMPARE_MS), { reason: 'busy' as const }) : read
  }
  /** Nennt die Plattform nichts, bleibt, was der Rechner von den Commits hat, mit dem Grund. */
  async function inspect(
    root: AbsolutePath,
    { id, platform }: PullRequest,
    signal: AbortSignal
  ): Promise<PrResult<PrInspection> | Shut> {
    const read = await reading(root).inspect(id, false, signal)
    if (!('reason' in read) || read.reason === 'outside-scope' || !platform || signal.aborted) return read
    const known = await inspectLocally(root, id, signal)
    return 'reason' in known ? read : onlyLocal(read.reason, known.value)
  }
  const view: ImplOf<'pull-request-view', 'main'> = {
    async list({ root }) {
      const [project, config] = await Promise.all([parts.workContexts.projectId(root), workflowConfigOf(parts, root)])
      if (!('value' in project)) return refusal('unavailable')
      const isOpen = (pr: PullRequest) => !isSettled(pr) && !service.isGone(project.value, pr)
      const listed = await reading(root).backlog((items) => items.filter(isOpen))
      if ('reason' in listed) return refusal(listed.reason)
      const { items, syncedAt, unassigned } = listed.value
      const problem = service.syncProblem(project.value)
      const seen = parts.git.view(root, viewer).then((sight) => sight?.forList())
      let branches: ReturnType<typeof checkouts> | undefined
      const shared = { config, sight: () => seen, checkedOut: () => (branches ??= checkouts(root, parts.git)) }
      const glances = await Promise.all(items.map((pr) => openRow(root, project.value, pr, shared)))
      const git = service.fetched(project.value)
      const unassignedBranches = unassigned.map(({ name, at, ahead, behind }) => ({
        name,
        updatedAt: at,
        ahead,
        behind
      }))
      return {
        value: {
          project: project.value,
          items: glances,
          branches: unassignedBranches,
          syncedAt,
          ...(problem && { problem }),
          ...(git && { git })
        }
      }
    },
    async past({ root, from }) {
      const [project, listed, config] = await Promise.all([
        parts.workContexts.projectId(root),
        // Einer mehr als die Seite: Er sagt, ob es eine weitere gibt.
        reading(root).list((items) => lastDone(items).slice(from, from + PAST + 1)),
        workflowConfigOf(parts, root)
      ])
      if (!('value' in project)) return refusal('unavailable')
      if ('reason' in listed) return refusal(listed.reason)
      const done = listed.value.items
      const items = done.slice(0, PAST).map((pr) => glanceOf(pr, [], config))
      return { value: { project: project.value, items, ...(done.length > PAST && { next: from + PAST }) } }
    },
    async refresh({ root, now }) {
      const done = await service.refresh(root, now)
      return 'reason' in done ? refusal(done.reason) : { value: {} }
    },
    async content({ root, id }) {
      const found = await pick(root, id)
      if ('reason' in found) return found
      const { project, pr } = found
      const [tickets, config] = await Promise.all([
        ticketsOf(root, project, pr, { glance: true }),
        workflowConfigOf(parts, root)
      ])
      const { problem: _unasked, ...view } = viewOf(pr, tickets, config, { reason: 'busy' })
      return { value: { glance: glanceOf(pr, tickets, config), view, recorded: isRecorded(pr) } }
    },
    async ticket({ root, id, path }) {
      const found = await pick(root, id)
      if ('reason' in found) return found
      const { project, pr } = found
      const [read] = (await ticketsOf(root, project, pr, { only: path })).map(({ ticket }) => ticket)
      return read ? { value: { title: read.title, markdown: read.markdown } } : { reason: 'missing' }
    },
    async read({ root, id, local, signal }) {
      if (signal.aborted) return refusal('unavailable')
      const found = await pick(root, id)
      if (signal.aborted) return refusal('unavailable')
      if ('reason' in found) return found
      const { project, pr } = found
      const [tickets, config, inspection] = await Promise.all([
        ticketsOf(root, project, pr, { glance: local }),
        workflowConfigOf(parts, root),
        local ? inspectQuickly(root, pr, signal) : inspect(root, pr, signal)
      ])
      if (signal.aborted || ('reason' in inspection && inspection.reason === 'outside-scope'))
        return refusal('unavailable')
      const outcomes = await outcomesOf(root, id, 'value' in inspection ? inspection.value : undefined)
      if (signal.aborted) return refusal('unavailable')
      const { problem, ...view } = viewOf(pr, tickets, config, inspection, outcomes)
      // Ohne die Plattform gefragt zu haben, ist noch offen, ob wirklich etwas fehlt.
      const known = problem && !(local && pr.platform) ? { ...view, problem } : view
      return { value: { glance: glanceOf(pr, tickets, config), view: known } }
    }
  }
  const handover: ImplOf<'pull-request-handover', 'main'> = {
    async hand({ root, id, move }) {
      const found = await pick(root, id)
      if ('reason' in found) return found
      const { project, pr } = found
      const { length } = await ticketsOf(root, project, pr)
      const done = await service.handOver(root, project, pr, { move, may: (fresh) => mayHandOver(fresh, length) })
      return 'reason' in done ? done : { value: true }
    },
    async asked({ root, id }) {
      const found = await pick(root, id)
      if ('reason' in found) return found
      const { project, pr } = found
      const [done, config] = await Promise.all([
        service.handOver(root, project, pr, { move: 'check', may: () => false }),
        workflowConfigOf(parts, root)
      ])
      if ('reason' in done) return done
      const { title, branch } = done.value
      const github = githubOf(done.value)
      if (!github || !branch) return { reason: 'github' }
      const handover = handoverOf(done.value) ?? null
      const asks = handover === 'question' && questionIn(await ticketsOf(root, project, done.value), config)
      return { value: { handover, question: asks || '', title, branch, number: github.number } }
    }
  }
  return { view, handover }
}
