/**
 * Pull Requests lesen (git/14): Liste, Einzelheiten und CI-Läufe, für das Fenster und für jeden anderen Aufrufer. Der
 * Besitzer sieht alles. Für jeden anderen fehlt, was für ihn zu ist (`./seen-pull-request.ts`), und der Datensatz selbst
 * zählt auch an seinem Ort im Hauptordner (`scan`). Fragt ein Aufruf die Plattform, liest er einmal und endet mit `signal`.
 */
import type { AbsolutePath } from '../../shared/brands'
import { githubOf } from '../../shared/pr-platform'
import type { WorkflowRead, WorkflowReport } from '../../shared/pr-actions'
import type { PrInspection, PrReason, PrResult, PrSnapshot, PullRequest } from '../../shared/pull-requests'
import { isOwner } from '../../shared/agent-api/caller'
import { agentView, type PathCaller } from '../ports/data-folder'
import type { RepositoryView } from '../ports/repository-view'
import { prChecks } from './checks'
import { lockedBy } from './place'
import { inspectionSeen, pullRequestSeen } from './seen-pull-request'
import type { PrParts, Workspace } from './workspace'

/** Der Grund, wenn der Ordner selbst oder die Arbeitskopie des Pull Requests für den Aufrufer zu ist. */
type Shut = { reason: 'outside-scope' }
type Runs = Extract<WorkflowReport, { kind: 'runs' }>
type Logs = Extract<WorkflowReport, { kind: 'logs' }>

/** Der Pull Request, wie der Aufrufer ihn sah: Hat sich sein Stand geändert oder ist ein anderes Konto aktiv, gilt nichts. */
interface RunsQuery {
  id: string
  /** Ohne Angabe der Commit aus dem letzten Abgleich. */
  head?: string | undefined
  login?: string | undefined
}
interface LogsQuery extends RunsQuery {
  run: number
  attempt: number
}

/** Die Fragen für einen Aufrufer in einer Umgebung. */
interface PullRequestReading {
  list(): Promise<PrResult<PrSnapshot> | Shut>
  /** `local`: nur der Vergleich aus lokalen Commits, ohne die Plattform zu fragen. */
  inspect(id: string, local: boolean, signal: AbortSignal): Promise<PrResult<PrInspection> | Shut>
  runs(query: RunsQuery, signal: AbortSignal): Promise<PrResult<Pick<Runs, 'runs' | 'more'>> | Shut>
  logs(query: LogsQuery, signal: AbortSignal): Promise<PrResult<Pick<Logs, 'text' | 'truncated'>> | Shut>
}

type Opened = <T>(
  root: AbsolutePath,
  work: (w: Workspace) => Promise<PrResult<T>>,
  view?: RepositoryView
) => Promise<PrResult<T>>

const outside = { reason: 'outside-scope' } as const
const cancelled = { reason: 'cancelled' } as const

export function foundIn(w: Workspace, id: string): PrResult<PullRequest> {
  const pr = w.view.items.find((item) => item.id === id)
  if (!pr) return { reason: 'missing' }
  const reason = lockedBy(w.catalog, pr)
  return reason ? { reason } : { value: pr }
}

/** CI-Läufe hängen an Repository, Nummer und Commit: Ein gesperrter Datensatz hindert sie nicht, solange er GitHub nennt. */
function foundOnGithub(w: Workspace, id: string): PrResult<PullRequest> {
  const pr = w.view.items.find((item) => item.id === id)
  return pr && githubOf(pr) ? { value: pr } : foundIn(w, id)
}

/** `opened` liest den Stand des Projekts, mit einer Sicht nur, was für sie offen ist. */
export function createReading(parts: PrParts, opened: Opened) {
  const remote = parts.ports.pullRequestGit

  async function comparedLocally(root: AbsolutePath, pr: PullRequest): Promise<PrResult<PrInspection>> {
    const compared = await remote.local?.(root, pr)
    if (!compared) return { reason: 'no-diff' }
    return 'reason' in compared || !pr.platform ? compared : { value: { ...compared.value, onlyLocal: true } }
  }

  /** Vergleich und Plattform, dazu die Prüfungen der Tickets aus `sources`. */
  async function inspected(
    root: AbsolutePath,
    pr: PullRequest,
    { local, signal, sources }: { local: boolean; signal?: AbortSignal | undefined; sources: PrParts }
  ): Promise<PrResult<PrInspection>> {
    const result = local ? await comparedLocally(root, pr) : await remote.inspect(root, pr, signal)
    if (signal?.aborted) return cancelled
    if ('reason' in result) return result
    return { value: { ...result.value, workflows: await prChecks(sources, root, pr, result.value.head) } }
  }

  /** CI-Läufe gibt es nur bei GitHub; ohne Plattform und bei einer anderen ist es ein Grund, keine leere Liste. */
  async function asked<Kind extends WorkflowReport['kind']>(
    root: AbsolutePath,
    pr: PullRequest,
    kind: Kind,
    { read, signal }: { read: (RunsQuery & Pick<LogsQuery, 'run' | 'attempt'>) | RunsQuery; signal: AbortSignal }
  ): Promise<PrResult<Extract<WorkflowReport, { kind: Kind }>>> {
    const github = githubOf(pr)
    if (!github || !remote.workflows) return { reason: 'unsupported' }
    const { repository, number } = github
    const { head = github.head, login } = read
    const target = { repository, number, head, ...(login !== undefined && { login }) }
    const input: WorkflowRead =
      'run' in read ? { ...target, op: 'logs', run: read.run, attempt: read.attempt } : { ...target, op: 'list' }
    const reply = await remote.workflows(root, input, signal)
    if (signal.aborted) return cancelled
    if ('reason' in reply) return reply
    const { value } = reply
    const wanted = (report: WorkflowReport): report is Extract<WorkflowReport, { kind: Kind }> => report.kind === kind
    return wanted(value) ? { value } : { reason: 'unavailable' }
  }

  const whole = {
    list: (root: AbsolutePath) => opened<PrSnapshot>(root, async (w) => ({ value: w.view })),
    inspect: (root: AbsolutePath, id: string, local: boolean, signal?: AbortSignal) =>
      opened<PrInspection>(root, async (w) => {
        const hit = foundIn(w, id)
        return 'reason' in hit ? hit : inspected(root, hit.value, { local, signal, sources: parts })
      })
  }

  function of(root: AbsolutePath, viewer: PathCaller): PullRequestReading {
    /** Ein Pull Request, wie der Aufrufer ihn sieht, mit seiner Sicht; der Besitzer bekommt ihn ganz. */
    async function onOne<T>(
      id: string,
      work: (pr: PullRequest, view: RepositoryView) => Promise<PrResult<T>>,
      find = foundIn
    ): Promise<PrResult<T> | Shut> {
      const view = await parts.git.view(root, viewer)
      if (!view) return outside
      let shut = false
      const answer = await opened<T>(
        root,
        async (w) => {
          const hit = find(w, id)
          if ('reason' in hit) return hit
          shut = !(await view.at(hit.value.worktree))
          return shut ? { reason: 'missing' } : work(await pullRequestSeen(hit.value, view), view)
        },
        view
      )
      return shut ? outside : answer
    }
    const sources = isOwner(viewer) ? parts : { ...parts, files: agentView(parts.files, viewer) }
    return {
      async list() {
        const view = await parts.git.view(root, viewer)
        if (!view) return outside
        return opened<PrSnapshot>(
          root,
          async ({ view: shown }) => ({
            value: { ...shown, items: await Promise.all(shown.items.map((pr) => pullRequestSeen(pr, view))) }
          }),
          view
        )
      },
      inspect: (id, local, signal) =>
        onOne(id, async (pr, view) => {
          const answer = await inspected(root, pr, { local, signal, sources })
          return 'reason' in answer ? answer : { value: await inspectionSeen(answer.value, pr, view) }
        }),
      runs: (read, signal) =>
        onOne(
          read.id,
          async (pr) => {
            const answer = await asked(root, pr, 'runs', { read, signal })
            return 'reason' in answer ? answer : { value: { runs: answer.value.runs, more: answer.value.more } }
          },
          foundOnGithub
        ),
      logs: (read, signal) =>
        onOne(
          read.id,
          async (pr) => {
            const answer = await asked(root, pr, 'logs', { read, signal })
            if ('reason' in answer) return answer
            return { value: { text: answer.value.text, truncated: answer.value.truncated } }
          },
          foundOnGithub
        )
    }
  }

  return { whole, of }
}

/** Ein Grund aus dieser Datei. */
export type ReadingReason = PrReason | Shut['reason']
