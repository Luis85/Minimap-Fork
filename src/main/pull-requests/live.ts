/**
 * Der frische Stand vom Git-Server und von GitHub, solange jemand die Liste ansieht (remote-control/19). Er liegt nur im Speicher: Ein
 * Abgleich im Hintergrund sperrt das Projekt nicht und macht keine offene Ansicht am Rechner veraltet.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import { sameRepository } from '../../shared/pr-platform'
import type { PullRequest } from '../../shared/pull-requests'
import { untilAborted } from '../../shared/util/until-aborted'
import type { SyncProblem } from '../../shared/pull-request-view'
import { readTicket } from '../../shared/workflow/markdown'
import type { Ticket } from '../../shared/workflow/model'
import type { CommitFile, PullRequestGit } from '../ports/pull-request-git'
import { parseRecord, ticketsIn } from '../../shared/pull-request-record'
import { recordPath } from './records'
import type { ProjectState } from './state'
import { MAX_TICKETS } from './view'

/** Kürzer als die Minute, in der eine Änderung ankommen soll. */
const EVERY_MS = 25_000
/** Auf Wunsch sofort, aber kein Dauerfeuer auf GitHub. */
const ASKED_MS = 3_000
/** So lange wartet, wer gleich etwas zeigen will: Git auf dem Rechner antwortet darin, GitHub oft nicht (remote-control/373). */
const GLANCE_MS = 300
/** So viele Tickets liest ein Abgleich je Pull Request: Was Git nicht hat, kommt einzeln von GitHub. */
const FAR_TICKETS = 100

/** Ein Ticket am Commit seines Pull Requests; `ticket` fehlt, wenn es dort nicht liegt. */
interface CommitTicket {
  path: string
  ticket: Ticket | undefined
}

/** `until`: So lange gilt ein Fehlschlag, damit ein ausgefallenes GitHub nicht jedes Lesen wieder aufhält. */
interface Tip {
  commit: string
  read: Promise<CommitTicket[] | undefined>
  until?: number
}

interface Live {
  startedAt: number
  /** Wie es dem Holen vom Git-Server ging; fehlt ohne Git-Server. */
  git?: { at?: number; failed?: true }
  running?: Promise<void> | undefined
  problem?: SyncProblem
  fresh?: Pick<ProjectState, 'remote' | 'login'> & { syncedAt: number }
  /** Je Commit: Er ändert sich nie, also wird jeder nur einmal gelesen. */
  tickets: Map<string, CommitTicket[]>
  /** Ebenso die Features, die der Datensatz dort nennt. */
  features: Map<string, string[]>
  /** Dasselbe für Branches ohne Stand von GitHub, je Pull Request. */
  tips: Map<string, Tip>
  /** Was Minimap selbst eben auf GitHub änderte, bis ein später begonnener Abgleich es auch nennt. */
  written: Map<string, { pull: PullRequest; at: number }>
}

type Remote = Pick<PullRequestGit, 'fetch' | 'refresh' | 'texts'>
type Texts = (files: CommitFile[]) => Promise<(string | undefined)[] | undefined>

function ticketAt({ commit, path }: CommitFile, text: string | undefined): CommitTicket {
  const entry = childEntry(ROOT_ENTRY, ...path.split('/'))
  return { path, ticket: entry && text !== undefined ? readTicket(entry, text, commit) : undefined }
}

/** Erst die Datensätze, dann die Tickets, die sie nennen. Ohne Antwort bleibt der Commit für den nächsten Abgleich offen. */
async function readCommits(
  pulls: { commit: string; pull: PullRequest }[],
  texts: Texts,
  known: Pick<Live, 'tickets' | 'features'>
) {
  const records = pulls.flatMap(({ commit, pull }) => {
    const path = recordPath(pull.description)
    return path ? [{ commit, path }] : []
  })
  const read = records.length ? await texts(records) : []
  if (!read) return
  const listed = new Map(records.map(({ commit }, index) => [commit, parseRecord(read[index] ?? '')?.item]))
  const files = pulls.flatMap(({ commit, pull }) =>
    (listed.get(commit)?.tickets ?? ticketsIn(pull.description)).slice(0, FAR_TICKETS).map((path) => ({ commit, path }))
  )
  const contents = files.length ? await texts(files) : []
  if (!contents) return
  for (const { commit } of pulls) {
    known.tickets.set(commit, [])
    const features = listed.get(commit)?.features
    if (features) known.features.set(commit, features)
  }
  for (const [index, file] of files.entries()) known.tickets.get(file.commit)?.push(ticketAt(file, contents[index]))
}

export function createLive(remote: Remote) {
  const projects = new Map<string, Live>()
  function liveOf(project: string): Live {
    const live = projects.get(project) ?? {
      startedAt: -Infinity,
      tickets: new Map<string, CommitTicket[]>(),
      features: new Map<string, string[]>(),
      tips: new Map<string, Tip>(),
      written: new Map<string, { pull: PullRequest; at: number }>()
    }
    projects.set(project, live)
    return live
  }

  async function fetchGit(root: AbsolutePath, live: Live): Promise<void> {
    const done = await remote.fetch?.(root)
    if (!done || ('reason' in done && done.reason === 'none')) delete live.git
    else live.git = 'value' in done ? { at: Date.now() } : { ...live.git, failed: true }
  }

  /** Erst Git, dann GitHub: Was schon geholt ist, muss GitHub nicht noch einmal nennen. Scheitert eins, gilt das andere. */
  async function run(root: AbsolutePath, live: Live, known: readonly PullRequest[]): Promise<void> {
    await fetchGit(root, live)
    const answer = await remote.refresh?.(root, known)
    if (!answer || 'reason' in answer) {
      live.problem = answer?.reason ?? 'unsupported'
      return
    }
    delete live.problem
    const { items, login } = answer.value
    live.fresh = { remote: items, login, syncedAt: live.startedAt }
    const open = items.flatMap((pull) =>
      pull.platform && !pull.closed && !pull.merged ? [{ commit: pull.platform.head, pull }] : []
    )
    const heads = new Set(open.map(({ commit }) => commit))
    for (const read of [live.tickets, live.features])
      for (const commit of read.keys()) if (!heads.has(commit)) read.delete(commit)
    const missing = open.filter(({ commit }) => !live.tickets.has(commit))
    if (missing.length) await readCommits(missing, async (files) => remote.texts?.(root, files), live)
  }

  async function readTip(root: AbsolutePath, pr: PullRequest, commit: string): Promise<CommitTicket[] | undefined> {
    const files = pr.tickets.slice(0, MAX_TICKETS).map((path) => ({ commit, path }))
    const texts = files.length ? await remote.texts?.(root, files) : []
    return texts && files.map((file, index) => ticketAt(file, texts[index]))
  }
  /** Jeder Commit wird einmal gelesen, auch wenn mehrere gleichzeitig fragen. */
  function tipOf(root: AbsolutePath, { tips }: Live, pr: PullRequest, commit: string): Tip['read'] {
    const before = tips.get(pr.id)
    if (before?.commit === commit && !(before.until && Date.now() >= before.until)) return before.read
    const tip: Tip = { commit, read: readTip(root, pr, commit).catch(() => undefined) }
    tips.set(pr.id, tip)
    void tip.read.then((read) => {
      if (!read) tip.until = Date.now() + EVERY_MS
    })
    return tip.read
  }

  return {
    /**
     * Höchstens alle 25 Sekunden je Projekt, auch nach einem Fehlschlag. `known`: der Stand, den es fortschreibt.
     * `asked`: Jemand will ihn jetzt; läuft schon ein Abgleich, wartet er auf dessen Ende.
     */
    async refresh(root: AbsolutePath, project: string, known: readonly PullRequest[], asked = false): Promise<void> {
      const live = liveOf(project)
      const now = Date.now()
      if (live.running) return asked ? live.running : undefined
      if (now - live.startedAt < (asked ? ASKED_MS : EVERY_MS)) return
      live.startedAt = now
      live.running = run(root, live, known).finally(() => (live.running = undefined))
      await live.running
    },
    /** Legt den frischen Stand über den gespeicherten, solange der nicht jünger ist. */
    apply(project: string, state: ProjectState): void {
      const live = projects.get(project)
      if (!live) return
      const { fresh, written } = live
      if (fresh && fresh.syncedAt > (state.syncedAt ?? 0)) Object.assign(state, fresh)
      for (const [id, { at }] of written) if (at < (state.syncedAt ?? 0)) written.delete(id)
      if (written.size) state.remote = state.remote.map((pull) => written.get(pull.id)?.pull ?? pull)
    },
    /** Merkt sich den Stand, den GitHub nach einer eigenen Änderung nannte; `before`: der bisher bekannte. */
    wrote(project: string, pull: PullRequest, before: PullRequest): void {
      const signals = before.platform?.head === pull.platform?.head ? before.platform?.signals : undefined
      if (pull.platform && signals) pull.platform.signals = signals
      liveOf(project).written.set(pull.id, { pull, at: Date.now() })
    },
    /**
     * Ob GitHub ihn nicht mehr als offen nennt, obwohl sein Datensatz auf dem Rechner das noch sagt. Ein Datensatz, der
     * jünger ist als der Abgleich, gilt weiter.
     */
    isGone(project: string, { platform, updatedAt = 0 }: PullRequest): boolean {
      const fresh = projects.get(project)?.fresh
      if (!fresh || platform?.kind !== 'github' || updatedAt > fresh.syncedAt) return false
      const same = fresh.remote.filter((pull) => pull.platform && sameRepository(pull.platform, platform))
      return same.length > 0 && !same.some((pull) => pull.platform?.number === platform.number)
    },
    problem: (project: string): SyncProblem | undefined => projects.get(project)?.problem,
    fetched: (project: string): Live['git'] => projects.get(project)?.git,
    /** Die Features, die sein Datensatz auf GitHub nennt; `undefined`, wenn er keine nennt oder nicht gelesen ist. */
    features: (project: string, { platform }: PullRequest): string[] | undefined =>
      platform ? projects.get(project)?.features.get(platform.head) : undefined,
    /**
     * Seine Tickets an der Spitze seines Branches auf dem Rechner, sonst am Commit auf GitHub (remote-control/531).
     * `glance`: Wer gleich etwas zeigen will, erfährt nach kurzer Zeit `late`, nie den älteren Stand von GitHub; das Lesen
     * geht weiter und gilt beim nächsten Mal.
     */
    async tickets(
      root: AbsolutePath,
      project: string,
      pr: PullRequest,
      glance = false
    ): Promise<CommitTicket[] | 'late' | undefined> {
      const live = liveOf(project)
      const { commit } = pr
      const tip = commit ? tipOf(root, live, pr, commit) : undefined
      const read =
        tip &&
        (await (glance
          ? untilAborted<CommitTicket[] | 'late' | undefined>(tip, AbortSignal.timeout(GLANCE_MS), 'late')
          : tip))
      return read ?? (pr.platform && live.tickets.get(pr.platform.head)) ?? undefined
    }
  }
}
