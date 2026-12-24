/**
 * Pull Requests auf dem Handy (remote-control/12): die der offenen Projekte, jeder einmal, auch wenn mehrere
 * Arbeitskopien seines Projekts offen sind. Der Kern kennt keinen Anbieter, nur die Fähigkeit `pull-request-view`. Aus
 * Kennungen des Handys werden hier Projekte des Rechners, ohne ihm Pfade zu nennen.
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { ImplOf } from '../../../shared/capabilities'
import type { PrGlance } from '../../../shared/pull-request-view'
import type { RemotePull, RemotePullView } from '../../../shared/remote-pulls'
import type { RemotePulls } from '../../ports/remote-control'
import type { remoteSessions } from './remote-sessions'

type Views = ImplOf<'pull-request-view', 'main'>
export type PullSource = () => Views | undefined
type Listed = Awaited<ReturnType<Views['list']>>
type Read = Awaited<ReturnType<Views['read']>>

interface PullsParts {
  source: PullSource
  remote: Pick<ReturnType<typeof remoteSessions>, 'openProjects' | 'isOpen'>
  /** Ob die Freigabe noch läuft. */
  current: () => boolean
}

export interface PullTarget {
  root: AbsolutePath
  project: string
  /** Die Kennung des Pull Requests auf dem Rechner. */
  pull: string
}

const unavailable = { reason: 'unavailable' } as const

const LIST_FRESH_MS = 5_000
/** Einzelheiten kosten mehrere Aufrufe bei GitHub. */
const VIEW_FRESH_MS = 30_000
/** Kurz, damit ein neuer Versuch wirklich neu fragt, und lang genug, dass ein wartendes Handy die Antwort noch abholt. */
const PROBLEM_FRESH_MS = 3_000

/** Merkt sich eine Antwort kurz; wer währenddessen fragt, wartet auf dieselbe. */
export function shortMemory<T>(freshMs: (value: T) => number) {
  const entries = new Map<string, { work: Promise<T>; until: number }>()
  return (key: string, load: () => Promise<T>): Promise<T> => {
    for (const [old, { until }] of entries) if (Date.now() >= until) entries.delete(old)
    const known = entries.get(key)
    if (known) return known.work
    const entry = { work: load(), until: Infinity }
    entries.set(key, entry)
    void entry.work.then(
      (value) => (entry.until = Date.now() + freshMs(value)),
      () => entries.delete(key)
    )
    return entry.work
  }
}

const ago = (at: number): number => Math.max(0, Date.now() - at)

function rowOf(id: string, project: string, { updatedAt, ...glance }: PrGlance): RemotePull {
  return { ...glance, id, project, ...(updatedAt !== undefined && { quietMs: ago(updatedAt) }) }
}

function shown(id: string, { project }: PullTarget, { glance, view }: Extract<Read, { value: unknown }>['value']) {
  const { comments, ...rest } = view
  const items = comments?.items.map(({ at, ...comment }) => ({
    ...comment,
    ...(at !== undefined && { agoMs: ago(at) })
  }))
  return {
    row: rowOf(id, project, glance),
    view: { ...rest, ...(comments && items && { comments: { items, total: comments.total } }) }
  } satisfies RemotePullView
}

export function remotePulls({ source, remote, current }: PullsParts) {
  const ids = new Map<string, string>()
  const targets = new Map<string, PullTarget>()
  const lists = shortMemory<Listed>(() => LIST_FRESH_MS)
  const views = shortMemory<Read>((read) => {
    const problem = 'value' in read ? read.value.view.problem : read.reason
    return !problem || problem === 'differs' ? VIEW_FRESH_MS : PROBLEM_FRESH_MS
  })

  function idOf(identity: string, target: PullTarget): string {
    const id = ids.get(identity) ?? crypto.randomUUID()
    ids.set(identity, id)
    targets.set(id, target)
    return id
  }

  /** Was das Handy unter dieser Kennung sah, solange die Freigabe läuft und das Projekt offen ist. */
  function targetOf(id: string): PullTarget | undefined {
    const target = targets.get(id)
    return target && current() && remote.isOpen(target.root) ? target : undefined
  }

  async function list(): ReturnType<RemotePulls['list']> {
    const offer = source()
    if (!offer || !current()) return { rows: [], projects: [] }
    const read = await Promise.all(
      remote.openProjects().map(async ({ path, name }) => {
        const listed = await lists(path, () => offer.list({ root: path }).catch(() => unavailable))
        return { path, name, listed }
      })
    )
    const rows = new Map<string, RemotePull>()
    const projects = new Map<string, Awaited<ReturnType<RemotePulls['list']>>['projects'][number]>()
    for (const { path, name, listed } of read) {
      if (!current() || !remote.isOpen(path)) continue
      if ('reason' in listed) {
        projects.set(path, { name, problem: listed.reason })
        continue
      }
      const { project, items, syncedAt } = listed.value
      if (projects.has(project)) continue
      projects.set(project, { name, ...(syncedAt !== null && { syncedMs: ago(syncedAt) }) })
      for (const glance of items) {
        const id = idOf(JSON.stringify([project, glance.id]), { root: path, project: name, pull: glance.id })
        rows.set(id, rowOf(id, name, glance))
      }
    }
    return { rows: [...rows.values()], projects: [...projects.values()] }
  }

  /**
   * Fragt `work` mit dem Pull Request. Kommt nichts, kann die Arbeitskopie, an der er hing, inzwischen zu sein: Hat das
   * Projekt noch eine andere offene, dort noch einmal.
   */
  async function at<T>(id: string, work: (target: PullTarget) => Promise<T | undefined>): Promise<T | undefined> {
    const before = targetOf(id)
    const found = before && (await work(before))
    if (found || !targets.has(id)) return found
    await list()
    const now = targetOf(id)
    return now && now.root !== before?.root ? work(now) : undefined
  }

  async function readAt(id: string, target: PullTarget): ReturnType<RemotePulls['read']> {
    const offer = source()
    if (!offer) return
    const { root, pull } = target
    const answer = await views(JSON.stringify([root, pull]), () =>
      offer.read({ root, id: pull }).catch(() => unavailable)
    )
    if (!targetOf(id)) return
    if ('value' in answer) return shown(id, target, answer.value)
    const { reason } = answer
    return reason === 'missing' ? undefined : { reason }
  }

  return {
    targetOf,
    at,
    available: () => current() && !!source(),
    list,
    read: (id: string) => at(id, (target) => readAt(id, target))
  }
}
