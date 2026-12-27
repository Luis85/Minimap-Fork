/**
 * Pull Requests auf dem Handy (remote-control/12): die der offenen Projekte, jeder einmal, auch wenn mehrere
 * Arbeitskopien seines Projekts offen sind. Der Kern kennt keinen Anbieter, nur die Fähigkeit `pull-request-view`. Aus
 * Kennungen des Handys werden hier Projekte des Rechners, ohne ihm Pfade zu nennen.
 */
import type { AbsolutePath } from '../../shared/brands'
import { pullDetails, pullRow } from '../../shared/remote/pull-rows'
import type { RemotePull, RemotePullList } from '../../shared/remote/pulls'
import { untilAborted } from '../../shared/util/until-aborted'
import { shortMemory } from '../../shared/util/short-memory'
import type { RemotePulls } from '../ports/remote-control'
import type { PullViews } from './sources'
import type { remoteSessions } from './visible-sessions'

type Listed = Awaited<ReturnType<PullViews['list']>>
type Read = Awaited<ReturnType<PullViews['read']>>

interface PullsParts {
  source: () => PullViews | undefined
  remote: Pick<ReturnType<typeof remoteSessions>, 'openProjects' | 'isOpen'>
  /** Ob die Freigabe noch läuft. */
  current: () => boolean
  now: () => number
}

export interface PullTarget {
  root: AbsolutePath
  project: string
  /** Die Kennung des Pull Requests auf dem Rechner. */
  pull: string
}

const unavailable = { reason: 'unavailable' } as const

const LIST_FRESH_MS = 5_000
/** Einzelheiten kosten mehrere Aufrufe bei der Plattform. */
const VIEW_FRESH_MS = 30_000
/** Kurz, damit ein neuer Versuch wirklich neu fragt, und lang genug, dass ein wartendes Handy die Antwort noch abholt. */
const PROBLEM_FRESH_MS = 3_000

/** Endet die letzte Geräteanfrage vor der Antwort, bricht auch der Netzabruf ab. Ein späterer Versuch fragt dann neu. */
function sharedViews(now: () => number) {
  interface Demand {
    work: Promise<Read>
    controller: AbortController
    readers: number
    until: number
  }
  const views = new Map<string, Demand>()
  function begin(key: string, load: (signal: AbortSignal) => Promise<Read>): Demand {
    const controller = new AbortController()
    const work = load(controller.signal).catch(() => unavailable)
    const demand = { work, controller, readers: 0, until: Infinity }
    views.set(key, demand)
    void work.then((read) => {
      const problem = 'value' in read ? read.value.view.problem : read.reason
      demand.until = now() + (!problem || problem === 'differs' ? VIEW_FRESH_MS : PROBLEM_FRESH_MS)
    })
    return demand
  }
  return async (key: string, signal: AbortSignal, load: (signal: AbortSignal) => Promise<Read>) => {
    if (signal.aborted) return
    for (const [id, { until }] of views) if (now() >= until) views.delete(id)
    const demand = views.get(key) ?? begin(key, load)
    demand.readers++
    try {
      return await untilAborted<Read | undefined>(demand.work, signal, undefined)
    } finally {
      if (--demand.readers === 0 && demand.until === Infinity) {
        views.delete(key)
        demand.controller.abort()
      }
    }
  }
}

export function remotePulls({ source, remote, current, now }: PullsParts) {
  const ids = new Map<string, string>()
  const repositories = new Map<AbsolutePath, { repo: string; targets: Map<string, PullTarget> }>()
  const lists = shortMemory<Listed>(() => LIST_FRESH_MS, now)
  const views = sharedViews(now)

  /** Eine Kopie darf nur mit einer Kennung arbeiten, die ihre eigene Liste kennt. */
  function targetOf(id: string, root?: AbsolutePath): PullTarget | undefined {
    if (!current()) return
    if (root) return remote.isOpen(root) ? repositories.get(root)?.targets.get(id) : undefined
    for (const { path } of remote.openProjects()) {
      const known = repositories.get(path)?.targets.get(id)
      if (known) return known
    }
    return
  }

  async function listAt(path: AbsolutePath, name: string): Promise<RemotePullList> {
    const offer = source()
    if (!offer || !current() || !remote.isOpen(path)) return { rows: [], projects: [] }
    const listed = await lists(path, () => offer.list({ root: path }).catch(() => unavailable))
    if (!current() || !source() || !remote.isOpen(path)) return { rows: [], projects: [] }
    if ('reason' in listed) return { rows: [], projects: [{ name, problem: listed.reason }] }
    const { project, items, syncedAt } = listed.value
    const targets = new Map<string, PullTarget>()
    const rows = new Map<string, RemotePull>()
    for (const glance of items) {
      const identity = JSON.stringify([project, glance.id])
      const id = ids.get(identity) ?? crypto.randomUUID()
      ids.set(identity, id)
      targets.set(id, { root: path, project: name, pull: glance.id })
      rows.set(id, pullRow(id, name, glance, now()))
    }
    repositories.set(path, { repo: project, targets })
    return {
      rows: [...rows.values()],
      projects: [{ name, ...(syncedAt !== null && { syncedMs: Math.max(0, now() - syncedAt) }) }]
    }
  }

  /** Auch zwei leere Listen desselben Repositories ergeben nur einen Eintrag fürs Handy. */
  function combine(parts: readonly { root: AbsolutePath; value: RemotePullList }[]): RemotePullList {
    const seen = new Set<string>()
    const result: RemotePullList = { rows: [], projects: [] }
    for (const { root, value } of parts) {
      if (!current() || !remote.isOpen(root) || !value.projects.length) continue
      const repo = value.projects[0]?.problem ? undefined : repositories.get(root)?.repo
      if (repo !== undefined) {
        if (seen.has(repo)) continue
        seen.add(repo)
      }
      result.rows.push(...value.rows)
      result.projects.push(...value.projects)
    }
    return result
  }

  async function list(): ReturnType<RemotePulls['list']> {
    return combine(
      await Promise.all(
        remote.openProjects().map(async ({ path, name }) => ({ root: path, value: await listAt(path, name) }))
      )
    )
  }

  async function at<T>(id: string, work: (target: PullTarget) => Promise<T | undefined>): Promise<T | undefined> {
    const target = targetOf(id)
    return target && work(target)
  }

  async function readAt(id: string, target: PullTarget, signal: AbortSignal): ReturnType<RemotePulls['read']> {
    const offer = source()
    if (!offer || targetOf(id, target.root)?.pull !== target.pull) return
    const { root, pull } = target
    const answer = await views(JSON.stringify([root, id]), signal, (shared) =>
      offer.read({ root, id: pull, signal: shared })
    )
    if (!answer || signal.aborted || !targetOf(id, root) || !source()) return
    if ('value' in answer) {
      const { glance, view } = answer.value
      return pullDetails(pullRow(id, target.project, glance, now()), view, now())
    }
    const { reason } = answer
    return reason === 'missing' ? undefined : { reason }
  }

  return {
    targetOf,
    listAt,
    readAt,
    combine,
    at,
    available: () => current() && !!source(),
    list,
    read: (id: string) => at(id, (target) => readAt(id, target, new AbortController().signal))
  }
}
