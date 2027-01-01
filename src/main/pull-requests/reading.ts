/**
 * Pull Requests lesen (git/14): Liste, Einzelheiten und CI-Läufe, für das Fenster und für jeden anderen Aufrufer. Der
 * Besitzer sieht alles. Für jeden anderen fehlt, was für ihn zu ist (`./seen-pull-request.ts`), und der Datensatz selbst
 * zählt auch an seinem Ort im Hauptordner (`scan`). Fragt ein Aufruf die Plattform, liest er einmal und endet mit `signal`.
 * Wie viele zugleich fragen und wer denselben Abruf teilt, regelt `fetches.ts`: Es holt immer den ganzen Pull Request, was
 * fehlen muss, fällt erst danach je Aufrufer weg.
 */
import type { AbsolutePath } from '../../shared/brands'
import { githubOf } from '../../shared/pr-platform'
import type { WorkflowRead, WorkflowReport } from '../../shared/pr-actions'
import { withRemote } from '../../shared/pr-checks'
import type { PrInspection, PrReason, PrResult, PrSnapshot, PullRequest } from '../../shared/pull-requests'
import { isOwner } from '../../shared/agent-api/caller'
import { agentView, type PathCaller } from '../ports/data-folder'
import type { PrStand } from '../ports/pull-request-git'
import type { RepositoryView } from '../ports/repository-view'
import { prChecks, projectChecksOf } from './checks'
import { createFetches, type FetchCall, type Fetches } from './fetches'
import { lockedBy } from './place'
import { inspectionSeen, pullRequestSeen, pullRequestsSeen } from './seen-pull-request'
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

type Backlog = PrSnapshot & Pick<Workspace, 'unassigned'>

/**
 * Welche Pull Requests eine Liste nennt; ohne Angabe alle. Was hier wegfällt, prüft niemand auf gesperrte Pfade: Das
 * kostet je Beschreibung viele Blicke auf die Festplatte (remote-control/373). Verlassen darf sich die Auswahl nur auf
 * Kennung, Stand und Zeiten, nicht auf Texte und Pfade, denn die sind noch ungekürzt.
 */
type Wanted = (items: readonly PullRequest[]) => readonly PullRequest[]

/** Die Fragen für einen Aufrufer in einer Umgebung. */
interface PullRequestReading {
  /** Ist die ganze Umgebung für den Aufrufer zu? Für Fragen, die nichts aus ihr lesen, etwa nach einem Anspruch. */
  shut(): Promise<boolean>
  list(wanted?: Wanted): Promise<PrResult<PrSnapshot> | Shut>
  /** Die Liste und dazu die Branches ohne Pull Request (remote-control/213). */
  backlog(wanted?: Wanted): Promise<PrResult<Backlog> | Shut>
  /** `local`: nur der Vergleich aus lokalen Commits, ohne die Plattform zu fragen. */
  inspect(id: string, local: boolean, signal: AbortSignal): Promise<PrResult<PrInspection> | Shut>
  runs(query: RunsQuery, signal: AbortSignal): Promise<PrResult<Pick<Runs, 'runs' | 'more'>> | Shut>
  logs(query: LogsQuery, signal: AbortSignal): Promise<PrResult<Pick<Logs, 'text' | 'truncated'>> | Shut>
}

/** Wer liest und was für ihn offen ist. */
export interface Seen {
  viewer: PathCaller
  view: RepositoryView
}

type Opened = <T>(root: AbsolutePath, work: (w: Workspace) => Promise<PrResult<T>>, seen?: Seen) => Promise<PrResult<T>>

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

/** Wer fragt und bis wann. */
type Asker = Pick<FetchCall, 'first' | 'signal'>

/** `opened` liest den Stand des Projekts, mit einer Sicht nur, was für sie offen ist. */
export function createReading(parts: PrParts, opened: Opened, fetches: Fetches) {
  const remote = parts.ports.pullRequestGit
  /** Eigene Plätze für Git: Der lokale Stand wartet nicht auf die Plattform und wird nie geteilt. */
  const local = createFetches()
  let asks = 0

  /** Eine Frage an Git auf einem dieser Plätze. */
  async function atGit<T>(
    root: AbsolutePath,
    { first, signal }: Asker,
    work: () => Promise<PrResult<T>>
  ): Promise<PrResult<T>> {
    const answer = await local.run(root, { key: String(asks++), first, signal }, work)
    if (signal.aborted) return cancelled
    return answer ?? { reason: 'unavailable' }
  }

  async function comparedLocally(root: AbsolutePath, pr: PullRequest, asker: Asker): Promise<PrResult<PrInspection>> {
    const { local: compare } = remote
    if (!compare) return { reason: 'no-diff' }
    const compared = await atGit(root, asker, () => compare(root, pr))
    return 'reason' in compared || !pr.platform ? compared : { value: { ...compared.value, onlyLocal: true } }
  }

  /** Ein Abruf bei der Plattform zu `repository`; `about` nennt alles, wovon er abhängt. */
  async function fetched<T>(
    root: AbsolutePath,
    { first, signal, about, repository }: Asker & Pick<FetchCall, 'repository'> & { about: unknown },
    work: (signal: AbortSignal) => Promise<PrResult<T>>
  ): Promise<PrResult<T>> {
    const answer = await fetches.run(root, { key: JSON.stringify(about), first, signal, repository }, work)
    if (signal.aborted) return cancelled
    return answer ?? { reason: 'unavailable' }
  }

  /** Der lokale Stand im Augenblick der Frage; `undefined`, wenn `remote` keinen kennt. */
  async function standFor(root: AbsolutePath, pr: PullRequest, asker: Asker): Promise<PrResult<PrStand | undefined>> {
    const { stand } = remote
    return stand ? atGit(root, asker, () => stand(root, pr)) : { value: undefined }
  }

  /**
   * Vergleich und Plattform, ganz: für jeden Aufrufer dasselbe. Einen laufenden Abruf teilt nur, wer denselben lokalen
   * Stand vor sich hat; nach einem Commit beginnt ein neuer.
   */
  async function compared(
    root: AbsolutePath,
    pr: PullRequest,
    onlyLocal: boolean,
    asker: Asker
  ): Promise<PrResult<PrInspection>> {
    if (onlyLocal) return comparedLocally(root, pr, asker)
    const stand = await standFor(root, pr, asker)
    if ('reason' in stand) return stand
    const { value } = stand
    const about = { about: ['inspect', pr, value?.key], repository: pr.platform?.repository }
    return fetched(root, { ...asker, ...about }, (signal) => remote.inspect(root, pr, signal, value))
  }

  /** Dazu die Prüfungen der Tickets aus `sources`; `pr`, wie der Aufrufer ihn sieht. */
  async function checked(
    root: AbsolutePath,
    pr: PullRequest,
    sources: PrParts,
    { value }: { value: PrInspection }
  ): Promise<{ value: PrInspection }> {
    const [workflows, projectChecks] = await Promise.all([
      prChecks(sources, root, pr, value.head),
      projectChecksOf(sources, root, pr, value)
    ])
    return {
      value: {
        ...value,
        workflows,
        ...(projectChecks && {
          projectChecks: withRemote(projectChecks, value.checks, value.checksPassed !== undefined)
        })
      }
    }
  }

  /** CI-Läufe gibt es nur bei GitHub; ohne Plattform und bei einer anderen ist es ein Grund, keine leere Liste. */
  async function asked<Kind extends WorkflowReport['kind']>(
    root: AbsolutePath,
    pr: PullRequest,
    kind: Kind,
    { read, asker }: { read: (RunsQuery & Pick<LogsQuery, 'run' | 'attempt'>) | RunsQuery; asker: Asker }
  ): Promise<PrResult<Extract<WorkflowReport, { kind: Kind }>>> {
    const github = githubOf(pr)
    const { workflows } = remote
    if (!github || !workflows) return { reason: 'unsupported' }
    const { repository, number } = github
    const { head = github.head, login } = read
    const target = { repository, number, head, ...(login !== undefined && { login }) }
    const input: WorkflowRead =
      'run' in read ? { ...target, op: 'logs', run: read.run, attempt: read.attempt } : { ...target, op: 'list' }
    const reply = await fetched(root, { ...asker, about: ['workflows', input], repository }, (signal) =>
      workflows(root, input, signal)
    )
    if ('reason' in reply) return reply
    const { value } = reply
    const wanted = (report: WorkflowReport): report is Extract<WorkflowReport, { kind: Kind }> => report.kind === kind
    return wanted(value) ? { value } : { reason: 'unavailable' }
  }

  const whole = {
    list: (root: AbsolutePath) => opened<PrSnapshot>(root, async (w) => ({ value: w.view })),
    /** Das Fenster liest mit Vorrang. Ein Gerät fragt über `of` mit eigener Sicht und ohne Vorrang. */
    inspect: (root: AbsolutePath, id: string, local: boolean, signal = new AbortController().signal) =>
      opened<PrInspection>(root, async (w) => {
        const hit = foundIn(w, id)
        if ('reason' in hit) return hit
        const answer = await compared(root, hit.value, local, { first: true, signal })
        return 'reason' in answer ? answer : checked(root, hit.value, parts, answer)
      })
  }

  function of(root: AbsolutePath, viewer: PathCaller): PullRequestReading {
    /** Ein Pull Request, ganz, mit der Sicht des Aufrufers: Was fehlen muss, lässt `work` weg. */
    async function onOne<T>(
      id: string,
      work: (whole: PullRequest, view: RepositoryView) => Promise<PrResult<T>>,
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
          return shut ? { reason: 'missing' } : work(hit.value, view)
        },
        { viewer, view: view.forList() }
      )
      return shut ? outside : answer
    }
    const first = isOwner(viewer)
    const sources = first ? parts : { ...parts, files: agentView(parts.files, viewer) }
    async function backlog(wanted: Wanted = (items) => items): Promise<PrResult<Backlog> | Shut> {
      const view = (await parts.git.view(root, viewer))?.forList()
      if (!view) return outside
      return opened<Backlog>(
        root,
        async ({ view: shown, unassigned }) => ({
          value: { ...shown, items: await pullRequestsSeen(wanted(shown.items), view), unassigned }
        }),
        { viewer, view }
      )
    }
    return {
      shut: async () => !(await parts.git.view(root, viewer)),
      backlog,
      async list(wanted) {
        const listed = await backlog(wanted)
        if ('reason' in listed) return listed
        const { unassigned: _unassigned, ...value } = listed.value
        return { value }
      },
      inspect: (id, local, signal) =>
        onOne(id, async (pr, view) => {
          const answer = await compared(root, pr, local, { first, signal })
          if ('reason' in answer) return answer
          const seen = { value: await inspectionSeen(answer.value, pr, view) }
          return checked(root, await pullRequestSeen(pr, view), sources, seen)
        }),
      runs: (read, signal) =>
        onOne(
          read.id,
          async (pr) => {
            const answer = await asked(root, pr, 'runs', { read, asker: { first, signal } })
            return 'reason' in answer ? answer : { value: { runs: answer.value.runs, more: answer.value.more } }
          },
          foundOnGithub
        ),
      logs: (read, signal) =>
        onOne(
          read.id,
          async (pr) => {
            const answer = await asked(root, pr, 'logs', { read, asker: { first, signal } })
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
