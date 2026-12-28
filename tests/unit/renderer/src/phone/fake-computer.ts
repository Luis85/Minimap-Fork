/** Der Rechner aus Sicht der Handyseite: beantwortet `fetch` wie `src/main/adapters/remote-control`. */
import type { StartProgress } from '@src/shared/remote/start-steps'
import type { RemoteFound, RemoteMentionRef } from '@src/shared/remote/mentions'
import { vi } from 'vitest'
import {
  idIn,
  remoteHeaders,
  remoteItems,
  remotePaths,
  type RemoteAction,
  type RemoteHistory,
  type RemoteInputRefusal,
  type RemoteOffer,
  type RemoteProject,
  type RemoteRow,
  type RemoteStarted,
  type RemoteView
} from '@src/shared/remote'
import type { RemoteAbout, RemoteLinked } from '@src/shared/remote/about'
import type { RemoteImage } from '@src/shared/remote/images'
import type { RemoteGroup, RemoteGroupOrder } from '@src/shared/remote/groups'
import { placed, placesAfter, placesOf } from '@src/renderer/src/phone/pulls/pull-order'
import { movedBeside } from '@src/renderer/src/phone/sessions/reorder'
import type { RemoteTarget, RemotePublished } from '@src/shared/remote/publish'
import type { RemoteWork, RemoteWorkDone } from '@src/shared/remote/work'
import {
  pullNeedsYou,
  type RemoteArranged,
  type RemoteArrangement,
  type RemoteHanded,
  type RemoteHandover,
  type RemotePull,
  type RemotePullAnswer,
  type RemotePullList,
  type RemotePullSessions
} from '@src/shared/remote/pulls'
import type { RemoteRanking } from '@src/shared/remote/ranking'
import { ranksAfter } from '@src/renderer/src/phone/pulls/feature-order'
import type { RemoteKnownProject, RemoteProjectOpen, RemoteProjectOpened } from '@src/shared/remote/projects'
import type { RemoteSeen } from '@src/shared/remote/seen'
import type { RemoteSight } from '@src/shared/remote/sight'
import type { RemoteUpdate } from '@src/shared/remote/update'
import { fakeInbox } from './fake-inbox'
import { fakePages } from './fake-pages'

export interface Sent {
  path: string
  body: unknown
}

const NOTHING: RemoteFound = { sessions: [], tickets: [], files: [], more: [] }

/** So viele Einträge schickt dieser Rechner auf einmal. */
export const PAGE = 4

const PAST = 2

export function fakeComputer() {
  const rows: RemoteRow[] = []
  const views = new Map<string, RemoteView>()
  /** Was die Seite über das Geöffnete meldete; kein Auftrag, darum nicht in `sent`. */
  const [sights, seen]: [RemoteSight[], RemoteSeen[]] = [[], []]
  /** Der ganze Verlauf je Session; davon geht wie am Rechner nur ein Ausschnitt hinaus. */
  const histories = new Map<string, RemoteHistory['entries']>()
  /** Fertige Aufträge, das Eigene eines Zweigs und die Berichte je Session, mit Stellen im ganzen Verlauf. */
  const marks = new Map<string, Pick<RemoteHistory, 'turns' | 'own' | 'pages' | 'made' | 'pictures' | 'links'>>()
  /** Die Kennungen der Aufträge, die im Verlauf einer Session stehen. */
  const arrived = new Map<string, string[]>()
  /** Die Einträge des Aufrufs, auf dessen Freigabe ein Chat wartet. */
  const waits = new Map<string, number[]>()
  /** Angaben zu einem Chat: was er schon weiß, und was er nach dem Lesen weiß (`fresh`; ohne ihn 404). */
  const abouts = new Map<string, { known: RemoteAbout; fresh?: RemoteAbout }>()
  /** Texte des Verknüpften, je Session, Art und Kennung wie in der Adresse. */
  const linked = new Map<string, RemoteLinked>()
  /** Gesendete Bilder, je Session, Auftrag und Nummer wie in der Adresse. */
  const pictures = new Map<string, RemoteImage>()
  const sent: Sent[] = []
  const streams = new Set<ReadableStreamDefaultController<Uint8Array>>()
  const state = {
    online: true,
    invitation: '123456',
    token: 'zugang',
    control: false,
    start: false,
    pulls: false,
    inbox: false,
    served: false,
    /** Die Fassung der Seite, die er ausliefert; die Seite im Test ist „alt“. */
    page: 'alt',
    /** Warum dieser Rechner Eingaben ablehnt; ohne Grund nimmt er sie an. */
    refuse: undefined as RemoteInputRefusal | undefined,
    missing: undefined as RemoteMentionRef[] | undefined,
    /** Was er zum letzten Update der App sagt. */
    update: {} as RemoteUpdate,
    /** Offen sind auch „minimap“ und jedes Projekt mit einem offenen Chat; sonst nur, was in `projects` steht. */
    implied: true
  }
  const inbox = fakeInbox()
  const pages = fakePages()
  const projects: RemoteProject[] = []
  /** Zuletzt geöffnete Projekte ohne Fenster, und was der Rechner auf das Öffnen antwortet. */
  const closed: RemoteProject[] = []
  const open = vi.fn<(order: RemoteProjectOpen) => RemoteProjectOpened | 'lost'>(({ project }) => {
    const at = closed.findIndex(({ id }) => id === project)
    if (at < 0) return { reason: 'missing' }
    projects.push(...closed.splice(at, 1))
    return {}
  })
  /** Offen, ohne dass der Test es eigens nennt. */
  const implied = (): RemoteProject[] => {
    const named = new Set([...projects, ...closed].map(({ name }) => name))
    const used = rows.filter((row) => !row.closed).map(({ project }) => project)
    return [...new Set(['minimap', ...used])]
      .filter((name) => !named.has(name))
      .map((name) => ({ id: `offen ${name}`, name }))
  }
  const known = (): RemoteKnownProject[] => [
    ...projects,
    ...(state.implied ? implied() : []),
    ...(state.start ? closed : []).map((project) => ({ ...project, closed: true as const }))
  ]
  function openProject(order: RemoteProjectOpen): Response {
    if (!state.start) return new Response('', { status: 403 })
    const answer = open(order)
    if (answer === 'lost') throw new TypeError('Failed to fetch')
    return Response.json(answer)
  }
  const pulls: RemotePullList = { rows: [], branches: [], projects: [] }
  /** Epics und Features; nur in der Liste, die nach ihnen fragt. */
  const board: Pick<RemotePullList, 'epics' | 'features'> = {}
  /** Einzelheiten je Pull Request; `pending`: Der Rechner liest noch. */
  /** Erledigte, die neuesten zuerst; `PAST` auf einer Seite. */
  const pastPulls: RemotePull[] = []
  const pullViews = new Map<string, RemotePullAnswer | 'pending'>()
  /** Was der Rechner ohne die Plattform hat; ohne Eintrag kann er das gerade nicht lesen. */
  const pullsAtOnce = new Map<string, RemotePullAnswer>()
  /** Sessions je Pull Request; ohne Eintrag kennt der Rechner ihn nicht. */
  const pullSessions = new Map<string, RemotePullSessions>()
  /** Jede gelesene Adresse. */
  const reads: string[] = []
  /** Was die Suche nach Einträgen aus Minimap findet, je Eingabe. */
  const finds = new Map<string, RemoteFound>()
  /** Angebot je Projekt; ohne Eintrag ist es nicht (mehr) offen. */
  const offers = new Map<string, RemoteOffer>()
  /** Antworten auf den nächsten Start der Reihe nach; `pending` oder ein Schritt: Der Rechner arbeitet noch daran. */
  const starts: (RemoteStarted | StartProgress | 'pending' | 'lost')[] = []
  /** Wohin der Draft-PR einer Idee ginge, und die Antworten auf „Draft-PR anlegen“ der Reihe nach. */
  const places = new Map<string, RemoteTarget>()
  const published: (RemotePublished | 'pending' | 'lost')[] = []
  /** Was aus den Änderungen eines Chats in einen Pull Request käme, und die Antworten auf den Auftrag. */
  const works = new Map<string, RemoteWork>()
  const worked: (RemoteWorkDone | 'pending' | 'lost')[] = []

  /** Antworten auf die Übergabe eines Pull Requests der Reihe nach; ohne Eintrag gelingt sie. */
  const handed: (RemoteHanded | 'lost')[] = []

  /** Die Antwort als JSON, ohne eine der Status, mit dem der Rechner ablehnt. */
  const found = (answer: object | false | undefined, refusal: number): Response =>
    answer ? Response.json(answer) : new Response('', { status: refusal })

  function events(signal: AbortSignal | null | undefined): Response {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        streams.add(controller)
        controller.enqueue(new TextEncoder().encode('data: changed\n\n'))
        signal?.addEventListener('abort', () => {
          if (streams.delete(controller)) controller.error(new Error('abgebrochen'))
        })
      }
    })
    return new Response(body, {
      headers: {
        [remoteHeaders.device]: 'a7f31c',
        [remoteHeaders.control]: String(state.control),
        [remoteHeaders.start]: String(state.start),
        [remoteHeaders.pulls]: String(state.pulls),
        [remoteHeaders.inbox]: String(state.inbox),
        [remoteHeaders.served]: String(state.served),
        [remoteHeaders.page]: state.page
      }
    })
  }
  function pair(token: string | undefined): Response {
    if (token !== state.invitation) return new Response('', { status: 401 })
    state.invitation = ''
    return new Response(state.token)
  }
  function hand({ pull, move }: RemoteHandover): Response {
    if (!state.start) return new Response('', { status: 403 })
    const answer = handed.shift() ?? {}
    if (answer === 'lost') throw new TypeError('Failed to fetch')
    const row = pulls.rows.find(({ id }) => id === pull)
    if (row && !answer.reason) {
      delete row.ready
      delete row.handover
      delete row.question
      Object.assign(row, move === 'take-back' ? { ready: true } : { handover: 'queued' })
    }
    return Response.json(answer)
  }
  /** Je Schritt der Stand davor, für „Rückgängig“; `arranged`: vorbereitete Antworten der Reihe nach. */
  const steps: ReturnType<typeof placesOf>[] = []
  const arranged: (RemoteArranged | 'lost')[] = []
  function arrange(order: RemoteArrangement): Response {
    if (!state.control) return new Response('', { status: 403 })
    const answer = arranged.shift() ?? {}
    if (answer === 'lost') throw new TypeError('Failed to fetch')
    if (answer.reason) return Response.json(answer)
    const now = placesOf(pulls.rows)
    const after = order.spot.how === 'back' ? steps.pop() : placesAfter(pulls.rows, order)
    if (order.spot.how !== 'back') steps.push(now)
    pulls.rows = pulls.rows.map((row) => placed(row, after?.get(row.id) ?? { under: row.under, place: row.place }))
    return Response.json(answer)
  }
  /** Die Rangfolge am Rechner; `revision` ändert sich mit jedem Schritt, und mit ihr, was die Liste nennt. */
  const ranks: { revision: number; before?: typeof board } = { revision: 1 }
  function rank({ revision, project: _project, ...move }: RemoteRanking): Response {
    if (!state.control) return new Response('', { status: 403 })
    if (revision !== `r${ranks.revision}`) return Response.json({ reason: 'changed' })
    const now = { ...board }
    Object.assign(board, move.spot.how === 'back' ? ranks.before : ranksAfter(now, { ...move, project: 'minimap' }))
    ranks.before = now
    return Response.json({ revision: `r${++ranks.revision}` })
  }
  const withRanking = () =>
    pulls.projects.map((one) => ({ ...one, ranking: { project: `offen ${one.name}`, revision: `r${ranks.revision}` } }))
  function sync(): Response {
    for (const project of pulls.projects) Object.assign(project, { syncedMs: 0, fetchedMs: 0 })
    return Response.json({})
  }
  /** Die nächste vorbereitete Antwort auf einen Start oder einen Draft-PR; beides braucht das Recht dazu. */
  function begin(answers: (object | 'pending' | 'lost')[]): Response {
    const answer = state.start ? answers.shift() : undefined
    if (answer === 'lost') throw new TypeError('Failed to fetch')
    if (answer === 'pending') return new Response('', { status: 202 })
    if (answer && 'running' in answer) return Response.json(answer, { status: 202 })
    return found(answer, 403)
  }
  function mark(action: RemoteAction): void {
    if (action.decision === 'rename') rows.find(({ id }) => id === action.id)!.title = action.name
    if (action.decision === 'move') rows.splice(0, rows.length, ...movedBeside(rows, action.id, action))
    if (action.decision !== 'favorite') return
    const row = rows.find(({ id }) => id === action.id)
    if (row && action.on) row.favorite = true
    else delete row?.favorite
  }
  /** Eigene Gruppen; jede neue heißt nach ihrer Stelle. */
  const groups: RemoteGroup[] = []
  function put(ids: readonly string[], group: string | undefined): void {
    for (const row of rows.filter(({ id }) => ids.includes(id))) {
      delete row.group
      if (group !== undefined) row.group = group
    }
  }
  function group(order: RemoteGroupOrder): Response {
    if (!state.control) return new Response('', { status: 403 })
    if ('name' in order && !order.name.trim()) return Response.json({ reason: 'empty' })
    if ('name' in order && groups.some(({ name }) => name === order.name)) return Response.json({ reason: 'taken' })
    if (order.do === 'create') {
      const id = `g${groups.length + 1}`
      groups.push({ id, name: order.name })
      put(order.sessions ?? [], id)
    } else if (order.do === 'put') put(order.sessions, order.group)
    else if (order.do === 'rename') groups.find(({ id }) => id === order.group)!.name = order.name
    else
      groups.splice(
        groups.findIndex(({ id }) => id === order.group),
        1
      )
    return Response.json({})
  }
  function receive(path: string, body: unknown): Response {
    if (path !== remotePaths.outcome) sent.push({ path, body })
    // Er kennt keine Kennung: Das Handy schickt den ganzen Auftrag noch einmal.
    if (path === remotePaths.outcome) return new Response('', { status: 404 })
    if (path === remotePaths.groups) return group(body as RemoteGroupOrder)
    if (path === remotePaths.switcher) return openProject(body as RemoteProjectOpen)
    const access = pages.receive(path, body)
    if (access) return state.control ? access : new Response('', { status: 403 })
    const taken = inbox.receive(path, body)
    if (taken) return state.start ? taken : new Response('', { status: 403 })
    if (path === remotePaths.sync) return sync()
    if (path === remotePaths.handover) return hand(body as RemoteHandover)
    if (path === remotePaths.arrange) return arrange(body as RemoteArrangement)
    if (path === remotePaths.rank) return rank(body as RemoteRanking)
    if (path === remotePaths.start) return begin(starts)
    if (path === remotePaths.publish) return begin(published)
    if (path === remotePaths.publishWork) return begin(worked)
    if (state.refuse) return Response.json({ reason: state.refuse, missing: state.missing }, { status: 409 })
    if (path === remotePaths.action) mark(body as RemoteAction)
    return new Response(null, { status: 204 })
  }
  function readPullSessions(id: string): Response {
    const { startIn, ...rest } = pullSessions.get(id) ?? { sessions: [] }
    return Response.json({ ...rest, ...(state.start && startIn && { startIn }) })
  }
  function readWaiting(): Response {
    return Response.json({
      pulls: pulls.rows.flatMap(({ id, handover }) => (handover === 'question' ? [id] : [])),
      others: pulls.rows.flatMap((pull) => (pull.handover !== 'question' && pullNeedsYou(pull) ? [pull.id] : []))
    })
  }
  function pastPage(from: number): RemotePullList {
    const next = from + PAST < pastPulls.length ? from + PAST : undefined
    const projects = pulls.projects.map(({ name }) => ({ name, ...(next !== undefined && { next }) }))
    return { rows: pastPulls.slice(from, from + PAST), branches: [], projects }
  }
  function readPulls(path: string): Response {
    if (!state.pulls) return new Response('', { status: 404 })
    const ofPull = idIn(remoteItems.pullSessions, path)
    if (ofPull !== undefined) return readPullSessions(ofPull)
    if (path === remotePaths.pulls) return Response.json(pulls)
    if (path === remotePaths.pullFeatures) return Response.json({ ...board, ...pulls, projects: withRanking() })
    if (path === remotePaths.waiting) return readWaiting()
    const from = idIn(remoteItems.pastPulls, path)
    if (from !== undefined) return Response.json(pastPage(Number(from)))
    const atOnce = idIn(remoteItems.pullAtOnce, path)
    if (atOnce !== undefined) return Response.json(pullsAtOnce.get(atOnce) ?? { reason: 'unavailable' })
    const view = pullViews.get(idIn(remoteItems.pull, path) ?? '')
    return view === 'pending' ? new Response('', { status: 202 }) : found(view, 404)
  }
  function page(id: string, before?: number): RemoteHistory | undefined {
    const all = histories.get(id)
    if (!all) return undefined
    const end = before ?? all.length
    const from = Math.max(0, end - PAGE)
    const { turns, own, pages: cards, made, pictures: sentIn, links } = marks.get(id) ?? {}
    return {
      from,
      entries: all.slice(from, end),
      ...(turns && { turns: turns.filter(({ at }) => at > from && at <= end) }),
      ...(sentIn && { pictures: sentIn.filter(({ at }) => at >= from && at < end) }),
      ...(links && { links }),
      ...(cards && { pages: cards.filter(({ at }) => at > from && at <= end) }),
      ...(made && { made: made.filter(({ at }) => at > from && at <= end) }),
      ...(own !== undefined && own >= from && own < end && { own }),
      ...(before === undefined && arrived.has(id) && { arrived: arrived.get(id) }),
      ...(waits.has(id) && { waits: waits.get(id) })
    }
  }
  /** Was das Handy nur mit dem passenden Recht erfährt. */
  function withRights({ requests, runId, continueIn }: RemoteView) {
    return {
      requests: state.control ? requests : undefined,
      runId: state.control || state.start ? runId : undefined,
      continueIn: state.start ? continueIn : undefined
    }
  }
  function readChat(id: string): Response {
    const view = views.get(id)
    if (!view) return new Response('', { status: 404 })
    // Was `undefined` ist, fehlt in der Antwort.
    return Response.json({ ...view, history: page(id), control: state.control, ...withRights(view) })
  }
  /** `range`: Kennung der Session und die Stelle, vor der es weitergeht. */
  function readEarlier(range: string): Response {
    const [id = '', before] = range.split('/')
    return Response.json(page(id, Number(before)))
  }
  function read(path: string): Response {
    reads.push(path)
    if (path === remotePaths.sessions) return Response.json(rows)
    if (path === remotePaths.groups) return Response.json(groups)
    if (path === remotePaths.projects) return found(state.start && projects, 403)
    if (path === remotePaths.switcher) return Response.json(known())
    if (path === remotePaths.update) return Response.json(state.update)
    const earlier = idIn(remoteItems.history, path)
    if (earlier !== undefined) return readEarlier(earlier)
    const project = idIn(remoteItems.offer, path)
    if (project !== undefined) return found(offers.get(project), 404)
    const wanted = idIn(remoteItems.find, path)
    if (wanted !== undefined) return found(finds.get(decodeURIComponent(wanted.split('/')[2] ?? '')) ?? NOTHING, 404)
    const idea = idIn(remoteItems.place, path)
    if (idea !== undefined) return found(state.start && places.get(idea), 403)
    const work = idIn(remoteItems.work, path)
    if (work !== undefined) return found(state.start && (works.get(work) ?? { reason: 'empty' }), 403)
    const ofPages = pages.read(path)
    if (ofPages) return ofPages
    const ofInbox = state.inbox ? inbox.read(path) : undefined
    if (ofInbox) return ofInbox
    const sheet = idIn(remoteItems.aboutAtOnce, path)
    if (sheet !== undefined) return found(abouts.get(sheet)?.known, 404)
    const connected = idIn(remoteItems.linked, path)
    if (connected !== undefined) return found(linked.get(connected), 404)
    const picture = idIn(remoteItems.image, path)
    if (picture !== undefined) return found(pictures.get(picture), 404)
    const fresh = idIn(remoteItems.about, path)
    if (fresh !== undefined) return found(abouts.get(fresh)?.fresh, 404)
    const chat = idIn(remoteItems.chat, path)
    return chat === undefined ? readPulls(path) : readChat(chat)
  }

  /** Der Rechner hält eine Anfrage, bevor er 202 antwortet. */
  const held = (signal: AbortSignal | null | undefined) =>
    new Promise<void>((resolve, reject) => {
      setTimeout(resolve, 1_000)
      signal?.addEventListener('abort', () => reject(new Error('abgebrochen')))
    })

  async function fetch(path: string, init: RequestInit = {}): Promise<Response> {
    init.signal?.throwIfAborted()
    if (!state.online) throw new TypeError('Failed to fetch')
    const token = new Headers(init.headers).get('Authorization')?.slice('Bearer '.length)
    if (path === remotePaths.pair) return pair(token)
    if (token !== state.token) return new Response('', { status: 401 })
    if (path.startsWith(remoteItems.events)) return events(init.signal)
    const told = path === remotePaths.sight ? sights : path === remotePaths.seen ? seen : undefined
    if (told) return new Response(String(told.push(JSON.parse(String(init.body)))))
    if (init.method === 'POST') return receive(path, JSON.parse(String(init.body)))
    const answer = read(path)
    if (answer.status === 202) await held(init.signal)
    return answer
  }

  return {
    rows,
    groups,
    views,
    histories,
    abouts,
    linked,
    pictures,
    marks,
    arrived,
    waits,
    sent,
    ...{ sights, seen },
    state,
    inbox,
    pages,
    projects,
    closed,
    open,
    pulls,
    board,
    ranks,
    pastPulls,
    pullViews,
    arranged,
    pullsAtOnce,
    pullSessions,
    reads,
    finds,
    offers,
    starts,
    places,
    published,
    works,
    worked,
    handed,
    fetch,
    add(row: Partial<RemoteRow> & { id: string }, view: Partial<RemoteView> = {}): void {
      const full: RemoteRow = {
        title: row.id,
        project: 'minimap',
        provider: 'claude',
        status: 'free',
        kind: 'native',
        ...row
      }
      rows.push(full)
      views.set(row.id, { sequence: 1, status: full.status, writable: false, ...view })
    },
    addPull(row: Partial<RemotePull> & { id: string }): RemotePull {
      const full: RemotePull = {
        title: row.id,
        project: 'minimap',
        stage: 'design',
        draft: true,
        review: false,
        blocked: false,
        blockers: [],
        ...row
      }
      pulls.rows.push(full)
      if (!pulls.projects.some(({ name }) => name === full.project))
        pulls.projects.push({ name: full.project, syncedMs: 5 * 60_000 })
      return full
    },
    /** Trennt alle offenen Ströme, wie der Rechner, wenn sich Rechte oder Bereiche ändern. */
    drop(): void {
      for (const stream of streams) stream.close()
      streams.clear()
    },
    /** Meldet allen offenen Strömen eine Änderung. */
    changed(): void {
      for (const stream of streams) stream.enqueue(new TextEncoder().encode('data: changed\n\n'))
    },
    actions: (): RemoteAction[] =>
      sent.filter(({ path }) => path === remotePaths.action).map(({ body }) => body as RemoteAction)
  }
}

/** Hält Aufträge an, bis `release` sie zum Rechner lässt. */
export function holdOrders(computer: ReturnType<typeof fakeComputer>): { release(): void } {
  let release = () => {}
  const waiting = new Promise<void>((resolve) => (release = resolve))
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (init?.method === 'POST') await waiting
    return computer.fetch(path, init)
  })
  return { release: () => release() }
}
