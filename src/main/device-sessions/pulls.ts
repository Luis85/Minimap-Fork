/**
 * Pull Requests auf dem Handy (remote-control/12): die der offenen Projekte, jeder einmal, auch wenn mehrere
 * Arbeitskopien seines Projekts offen sind. Der Kern kennt keinen Anbieter, nur die Fähigkeiten `pull-request-view` und
 * `pull-request-handover`. Aus Kennungen des Handys werden hier Projekte des Rechners, ohne ihm Pfade zu nennen.
 */
import type { phoneNames } from './phone-ids'
import type { AbsolutePath } from '../../shared/brands'
import { branchRow, pullDetails, pullRow } from '../../shared/remote/pull-rows'
import type { PrGlance } from '../../shared/pull-request-view'
import type { HandoverMove, HandoverRefusal } from '../../shared/pull-request-handover'
import {
  pullNeedsYou,
  type RemoteArranged,
  type RemoteArrangement,
  type RemoteHanded,
  type RemotePull,
  type RemotePullList,
  type RemotePullTicketAnswer
} from '../../shared/remote/pulls'
import { shortMemory } from '../../shared/util/short-memory'
import { documentOf } from './documents'
import { pullViews } from './pull-views'
import type { PullOrder } from '../ports/pull-order'
import { moved, openAbove, type OwnOrder } from '../../shared/remote/own-order'
import type { RemotePulls } from '../ports/remote-control'
import type { OpenEnvironment } from '../ports/window-registry'
import type { ListedFeatures } from './pull-features'
import type { PullHandover, PullViews } from './sources'
import type { remoteSessions } from './visible-sessions'

type Listed = Awaited<ReturnType<PullViews['list']>>
type ProjectRow = Awaited<ReturnType<RemotePulls['list']>>['projects'][number]

/** Pull Requests, an denen ein Chat arbeitet oder auf dich wartet; alle anderen fehlen. */
export type PullChats = ReadonlyMap<string, NonNullable<RemotePull['chat']>>

interface PullsParts {
  source: () => PullViews | undefined
  handover: () => PullHandover | undefined
  /** Bringt den Entwurf der Idee dahinter auf GitHub auf den letzten Stand, oder nennt, was dem im Weg ist. */
  renewed: (target: PullTarget) => Promise<HandoverRefusal | undefined>
  /** Lässt den Autopiloten daran, wenn hier niemand mehr arbeitet (`pull-sessions.ts`). */
  handToAutopilot: (target: PullTarget, work: () => Promise<RemoteHanded>) => Promise<RemoteHanded>
  /** Wie es den Chats zu den Pull Requests einer Arbeitskopie geht, nach der Kennung des Rechners. */
  chatsOn: (root: AbsolutePath) => Promise<PullChats>
  /** Die Epics und Features einer Arbeitskopie; `undefined`, wenn sie sich nicht lesen lassen. */
  featuresIn?:
    | ((environment: OpenEnvironment, rows: readonly RemotePull[]) => Promise<ListedFeatures | undefined>)
    | undefined
  /** Die eigene Ordnung je Projekt. */
  own: PullOrder
  remote: Pick<ReturnType<typeof remoteSessions>, 'openProjects' | 'isOpen'>
  /** Ob die Freigabe noch läuft. */
  current: () => boolean
  nameOf: ReturnType<typeof phoneNames>
  now: () => number
}

export interface PullTarget {
  root: AbsolutePath
  project: string
  /** Die Kennung des Pull Requests auf dem Rechner. */
  pull: string
  number?: number | undefined
}

/** Eine Arbeitskopie: ihr Projekt und was das Handy aus ihr kennt; `past`: was ihre Liste nicht mehr führt. */
interface Copy {
  repo: string
  listed: Map<string, PullTarget>
  past: Map<string, PullTarget>
  /** Ihre letzte Liste ließ sich nicht lesen. */
  unread?: boolean
}

/** Was von einem Pull Request bekannt ist, den die Liste nicht führt. */
interface PastPull extends Pick<PrGlance, 'id' | 'title'> {
  number?: number | undefined
  platform?: PrGlance['platform'] | undefined
}

const unavailable = { reason: 'unavailable' } as const
const nothing = (): RemotePullList => ({ rows: [], branches: [], projects: [] })
/** Für Leser, die niemand abbricht. */
const lasting = () => new AbortController().signal

const LIST_FRESH_MS = 5_000
/** So oft sieht der Rechner nach, solange das Handy das Backlog nicht zeigt; wie für die Autopiloten (ADR 0050). */
const GLANCE_MS = 5 * 60_000

export function remotePulls(parts: PullsParts) {
  const { source, handover, renewed, handToAutopilot, chatsOn, featuresIn, own, remote, current, nameOf, now } = parts
  const ids = new Map<string, string>()
  const copies = new Map<AbsolutePath, Copy>()
  const freshLists = () => shortMemory<Listed>(() => LIST_FRESH_MS, now)
  const readAfresh = () => ({
    lists: freshLists(),
    views: pullViews(now)
  })
  let memory = readAfresh()
  /** Wann zuletzt jemand Neues holen ließ. */
  let refreshedAt = -Infinity
  /** Der Abgleich, den gerade jemand verlangt; wer auch fragt, wartet auf denselben. */
  let syncing: Promise<object> | undefined
  /** Übergaben, die gerade laufen: Wer erneut fragt, wartet auf dieselbe. */
  const handing = new Map<string, Promise<RemoteHanded>>()
  /** Je Projekt der letzte Schritt an der eigenen Ordnung, für „Rückgängig“ (318). */
  const steps = new Map<string, { pull: string; before: OwnOrder; after: OwnOrder }>()

  function copyOf(root: AbsolutePath, repo: string): Copy {
    const known = copies.get(root)
    if (known?.repo === repo) return known
    const copy: Copy = { repo, listed: new Map(), past: new Map() }
    copies.set(root, copy)
    return copy
  }

  /** Die Zeile eines Pull Requests, unter der Kennung, die er in jeder Arbeitskopie seines Projekts hat. */
  function rowOf(repo: string, { path, name }: OpenEnvironment, glance: PrGlance, known: Copy['listed']): RemotePull {
    const { id: pull, number } = glance
    const identity = JSON.stringify([repo, pull])
    const id = ids.get(identity) ?? nameOf('pull', identity)
    ids.set(identity, id)
    known.set(id, { root: path, project: name, pull, number })
    return pullRow(id, name, glance, now())
  }

  /**
   * Was das Handy unter dieser Kennung sah, solange die Freigabe läuft und das Projekt offen ist. Eine Arbeitskopie nimmt
   * nur Kennungen an, die sie selbst nannte.
   */
  function targetOf(id: string, root?: AbsolutePath): PullTarget | undefined {
    if (!current()) return
    const at = (path: AbsolutePath) => copies.get(path)?.listed.get(id) ?? copies.get(path)?.past.get(id)
    if (root) return remote.isOpen(root) ? at(root) : undefined
    for (const { path } of remote.openProjects()) {
      const known = at(path)
      if (known) return known
    }
    return
  }

  /** Holt im Hintergrund Neues vom Git-Server und von GitHub; die nächste Liste nennt es. Ein Fehlschlag steht dann dort als Grund. */
  function refresh(roots = remote.openProjects().map(({ path }) => path)): void {
    if (!current()) return
    refreshedAt = now()
    for (const root of roots)
      void source()
        ?.refresh({ root })
        .catch(() => unavailable)
  }

  /** Gleicht jetzt ab und wartet darauf; danach ist die Liste neu gelesen. Was scheiterte, nennt sie selbst. */
  async function syncNow(): Promise<object> {
    const offer = source()
    if (!offer || !current()) return {}
    const roots = remote.openProjects().map(({ path }) => path)
    await Promise.all(roots.map((root) => offer.refresh({ root, now: true }).catch(() => unavailable)))
    memory = readAfresh()
    return {}
  }

  const readList = (offer: PullViews, root: AbsolutePath): Promise<Listed> =>
    memory.lists(root, () => offer.list({ root }).catch(() => unavailable))

  /** Die Zeilen der Pull Requests in `root`, nach der Kennung auf dem Rechner. */
  async function rowsIn({ path, name }: OpenEnvironment): Promise<Map<string, RemotePull>> {
    const offer = source()
    const listed = offer && (await readList(offer, path))
    if (!listed || 'reason' in listed) return new Map()
    const { project, items } = listed.value
    const { listed: known } = copyOf(path, project)
    return new Map(items.map((glance) => [glance.id, rowOf(project, { path, name }, glance, known)]))
  }

  /** Die Zeile eines gemergten oder geschlossenen, den die Liste nicht mehr führt; mit ihr lässt er sich weiter öffnen. */
  async function pastIn(
    { path, name }: OpenEnvironment,
    { id, number, title, platform }: PastPull
  ): Promise<RemotePull | undefined> {
    const offer = source()
    const listed = offer && (await readList(offer, path))
    if (!listed || 'reason' in listed) return undefined
    const unmarked = { stage: null, draft: false, review: false, blocked: false, blockers: [] }
    const named = { id, title, ...(number !== undefined && { number }), ...(platform && { platform }) }
    const { project } = listed.value
    return rowOf(project, { path, name }, { ...named, ...unmarked }, copyOf(path, project).past)
  }

  /** Die Pull Requests in `root`, an denen der Autopilot nach dem Stand auf dem Rechner arbeitet oder gleich arbeitet. */
  async function handedIn(root: AbsolutePath): Promise<string[]> {
    const offer = source()
    const listed = offer && (await readList(offer, root))
    if (!listed || 'reason' in listed) return []
    return listed.value.items
      .filter(({ handover: state }) => state === 'queued' || state === 'running')
      .map(({ id }) => id)
  }

  /** Wie alt der Abgleich eines Projekts ist und was ihm im Weg steht. */
  function projectRow(
    name: string,
    { syncedAt, problem, git }: Extract<Listed, { value: unknown }>['value']
  ): ProjectRow {
    return {
      name,
      ...(syncedAt !== null && { syncedMs: Math.max(0, now() - syncedAt) }),
      ...(problem && { problem }),
      ...(git?.at !== undefined && { fetchedMs: Math.max(0, now() - git.at) }),
      ...(git?.failed && { fetchFailed: true as const })
    }
  }

  /** Die Liste einer Arbeitskopie. `withFeatures`: dazu ihre Features, und unter welcher Kennung sich das Projekt ordnen lässt. */
  async function listAt(path: AbsolutePath, name: string, withFeatures?: { project: string }): Promise<RemotePullList> {
    const offer = source()
    if (!offer || !current() || !remote.isOpen(path)) return nothing()
    const listed = await readList(offer, path)
    if (!current() || !source() || !remote.isOpen(path)) return nothing()
    if ('reason' in listed) {
      const known = copies.get(path)
      if (known) known.unread = true
      return { ...nothing(), projects: [{ name, problem: listed.reason }] }
    }
    const { project, items, branches = [] } = listed.value
    const known: Copy['listed'] = new Map()
    const chats: PullChats = await chatsOn(path).catch(() => new Map())
    if (!current() || !source() || !remote.isOpen(path)) return nothing()
    const listedRows = new Map(items.map((one) => [one.id, rowOf(project, { path, name }, one, known)]))
    const mine = own.of(project)
    const places = new Map(mine.order.map((id, place) => [id, place]))
    const rows = [...listedRows].map(([id, row]) => {
      const chat = chats.get(id)
      const above = openAbove(mine, id, (one) => listedRows.has(one))
      const under = above === undefined ? undefined : listedRows.get(above)?.id
      const place = places.get(id)
      return { ...row, ...(chat && { chat }), ...(under && { under }), ...(place !== undefined && { place }) }
    })
    const sorted = withFeatures && (await featuresIn?.({ path, name }, rows).catch(() => undefined))
    const { revision, ...board } = sorted ?? {}
    if (!current() || !source() || !remote.isOpen(path)) return nothing()
    Object.assign(copyOf(path, project), { listed: known, unread: false })
    return {
      rows,
      ...board,
      branches: branches.map((branch) => branchRow(name, branch, now())),
      projects: [
        {
          ...projectRow(name, listed.value),
          ...(withFeatures && revision !== undefined && { ranking: { ...withFeatures, revision } })
        }
      ]
    }
  }

  /** Eine Seite der erledigten einer Arbeitskopie. Ohne Abgleich und ohne Gedächtnis: Danach fragt nur, wer sie sehen will. */
  async function pastAt(path: AbsolutePath, name: string, from: number): Promise<RemotePullList> {
    const offer = source()
    if (!offer || !current() || !remote.isOpen(path)) return nothing()
    const read = await offer.past({ root: path, from }).catch(() => unavailable)
    if (!current() || !source() || !remote.isOpen(path)) return nothing()
    if ('reason' in read) return { ...nothing(), projects: [{ name, problem: read.reason }] }
    const { project, items, next } = read.value
    const { past } = copyOf(path, project)
    const rows = items.map((one) => rowOf(project, { path, name }, one, past))
    return { ...nothing(), rows, projects: [{ name, ...(next !== undefined && { next }) }] }
  }

  /** Das Projekt der Arbeitskopie, wenn sich ihre letzte Liste lesen ließ. */
  function readRepo(root: AbsolutePath): string | undefined {
    const copy = copies.get(root)
    return copy?.unread ? undefined : copy?.repo
  }

  /** Mehrere Arbeitskopien desselben Projekts ergeben auf dem Handy nur einen Eintrag, auch wenn ihre Listen leer sind. */
  function combine(lists: readonly { root: AbsolutePath; value: RemotePullList }[]): RemotePullList {
    const seen = new Set<string>()
    const result = nothing()
    for (const { root, value } of lists) {
      if (!current() || !remote.isOpen(root) || !value.projects.length) continue
      const repo = readRepo(root)
      if (repo !== undefined && seen.has(repo)) continue
      if (repo !== undefined) seen.add(repo)
      result.rows.push(...value.rows)
      result.branches.push(...value.branches)
      for (const key of ['epics', 'features'] as const)
        if (value[key]) Object.assign(result, { [key]: [...(result[key] ?? []), ...value[key]] })
      result.projects.push(...value.projects)
    }
    return result
  }

  async function list(): Promise<RemotePullList> {
    const lists = remote.openProjects().map(async ({ path, name }) => ({ root: path, value: await listAt(path, name) }))
    return combine(await Promise.all(lists))
  }

  /**
   * Fragt `work` mit dem Pull Request. Kommt nichts, kann die Arbeitskopie, an der er hing, inzwischen zu sein: Hat das
   * Projekt noch eine andere offene, dort noch einmal.
   */
  async function at<T>(id: string, work: (target: PullTarget) => Promise<T | undefined>): Promise<T | undefined> {
    const before = targetOf(id)
    const found = before && (await work(before))
    if (found || ![...ids.values()].includes(id)) return found
    await list()
    const now = targetOf(id)
    return now && now.root !== before?.root ? work(now) : undefined
  }

  async function readAt(
    id: string,
    target: PullTarget,
    signal: AbortSignal,
    part: 'full' | 'atOnce' = 'full'
  ): ReturnType<RemotePulls['read']> {
    const offer = source()
    const known = () => targetOf(id, target.root)?.pull === target.pull
    if (!offer || !known()) return
    const answer = await memory.views[part](offer, target, signal)
    if (!answer || signal.aborted || !known() || !source()) return
    if ('value' in answer) {
      const { value, at: since, pending } = answer
      const details = pullDetails(pullRow(id, target.project, value.glance, now()), value.view, now())
      return {
        ...details,
        ...(since !== undefined && { agoMs: Math.max(0, now() - since) }),
        ...(pending && { pending })
      }
    }
    const { reason } = answer
    return reason === 'missing' ? undefined : { reason }
  }

  /** Eines seiner Tickets; ohne es nichts. */
  async function ticketAt({ root, pull }: PullTarget, path: string): Promise<RemotePullTicketAnswer | undefined> {
    const read = await source()
      ?.ticket({ root, id: pull, path })
      .catch(() => ({ reason: 'busy' }) as const)
    if (!read || !source()) return undefined
    if ('value' in read) return documentOf(read.value.markdown, read.value.title)
    return read.reason === 'missing' ? undefined : { reason: 'unavailable' }
  }

  async function handAt(id: string, move: HandoverMove, authorized: () => boolean): Promise<RemoteHanded> {
    const target = targetOf(id)
    if (!target || !authorized()) return { reason: 'missing' }
    if (move === 'take-back') return order(target, move, authorized)
    const waits = move === 'give' ? await renewed(target) : undefined
    return waits ? { reason: waits } : handToAutopilot(target, () => order(target, move, authorized))
  }

  async function order(
    { root, pull }: PullTarget,
    move: HandoverMove,
    authorized: () => boolean
  ): Promise<RemoteHanded> {
    if (!authorized()) return { reason: 'missing' }
    const done = await handover()
      ?.hand({ root, id: pull, move })
      .catch(() => ({ reason: 'uncertain' }) as const)
    memory = readAfresh()
    if (done && 'value' in done) return {}
    return { reason: !done || done.reason === 'unavailable' ? 'github' : done.reason }
  }

  /** Nimmt den letzten Schritt zurück; änderte seitdem ein anderes Gerät etwas, bleibt dessen Stand. */
  function takeBack(repo: string, pull: string): RemoteArranged {
    const step = steps.get(repo)
    if (step?.pull !== pull || JSON.stringify(own.of(repo)) !== JSON.stringify(step.after)) return { reason: 'changed' }
    if (!own.save(repo, step.before)) return { reason: 'failed' }
    steps.delete(repo)
    return {}
  }

  /** Ändert nur die eigene Ordnung, in einem Zug: Was ein anderes Gerät inzwischen legte, zählt schon mit. */
  function arrange({ pull, spot, seen }: RemoteArrangement, authorized: () => boolean): RemoteArranged {
    const target = authorized() ? targetOf(pull) : undefined
    const copy = target && copies.get(target.root)
    if (!target || !copy) return { reason: 'gone' }
    const { repo } = copy
    if (spot.how === 'back') return takeBack(repo, target.pull)
    const known = (id: string) => copy.listed.get(id)?.pull
    const open = new Set([...copy.listed.values()].map((one) => one.pull))
    const at = spot.how === 'top' ? undefined : known(spot.at)
    if (!open.has(target.pull) || (spot.how !== 'top' && at === undefined)) return { reason: 'gone' }
    const before = own.of(repo)
    const after = moved(
      before,
      target.pull,
      spot.how === 'top' || at === undefined ? { how: 'top' } : { how: spot.how, at },
      {
        seen: seen.flatMap((id) => known(id) ?? []),
        isOpen: (id) => open.has(id)
      }
    )
    if (!after) return { reason: 'within' }
    if (!own.save(repo, after)) return { reason: 'failed' }
    steps.set(repo, { pull: target.pull, before, after: own.of(repo) })
    return {}
  }

  return {
    arrange,
    handedIn,
    hand({ pull, move }: Parameters<RemotePulls['hand']>[0], authorized: () => boolean): Promise<RemoteHanded> {
      const key = pull + move
      const running = handing.get(key)
      if (running) return running
      const work = handAt(pull, move, authorized).finally(() => handing.delete(key))
      handing.set(key, work)
      return work
    },
    rowsIn,
    pastIn,
    targetOf,
    at,
    /** Zeigt jemand die Liste, holt der Rechner für sie Neues. */
    listAt(root: AbsolutePath, name: string, withFeatures?: { project: string }) {
      refresh([root])
      return listAt(root, name, withFeatures)
    },
    pastAt,
    readAt,
    /** Hier änderte sich eine Akte: Was vom Rechner kommt, liest die nächste Frage neu, ohne die Plattform (530). */
    renew() {
      memory.lists = freshLists()
      memory.views.renew()
    },
    ticketAt,
    combine,
    available: () => current() && !!source(),
    sync: () => (syncing ??= syncNow().finally(() => (syncing = undefined))),
    /** Fragt nur, wer die Liste gerade zeigt; daran hängt der Abgleich. */
    list() {
      refresh()
      return list()
    },
    async waiting(): ReturnType<RemotePulls['waiting']> {
      if (now() - refreshedAt >= GLANCE_MS) refresh()
      const { rows } = await list()
      const asks = rows.filter(pullNeedsYou)
      const idsOf = (question: boolean) =>
        asks.filter(({ handover: state }) => (state === 'question') === question).map(({ id }) => id)
      return { pulls: idsOf(true), others: idsOf(false) }
    },
    read: (id: string) => at(id, (target) => readAt(id, target, lasting())),
    ticket: (id: string, path: string) => at(id, (target) => ticketAt(target, path)),
    readAtOnce: (id: string) => at(id, (target) => readAt(id, target, lasting(), 'atOnce'))
  }
}
