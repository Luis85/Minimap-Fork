/**
 * Alles, was die Freigabe dem Handy anbietet: Liste und Verlauf der Sessions, Eingaben, Starts und Pull Requests. Hier
 * laufen die Teile zusammen; jede Eingabe prüft neu, ob das Projekt der Session noch ein Fenster hat.
 */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { RemoteHistory, RemoteRow, RemoteView } from '../../shared/remote'
import { continuable, inOrder, rowOf } from '../../shared/remote/rows'
import type { Disposable } from '../ports/disposable'
import type { RemoteChat } from '../ports/remote-control'
import type { OpenEnvironment } from '../ports/window-registry'
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import type { IdeaPublisher } from './idea-publisher'
import { remoteAbouts } from './about'
import { remoteAgents } from './agents'
import { linkedChats } from './chat-links'
import { chatPublisher } from './chat-publisher'
import { remoteIdeas } from './ideas'
import { remoteInbox } from './inbox'
import { remoteArrivals } from './arrivals'
import { folderOf, remoteBranches } from './branches'
import { remoteContinuation } from './continuation'
import { remoteFavorites } from './favorites'
import { groupAccess } from './groups'
import { remoteOrder } from './order'
import { imageModels } from './image-models'
import { goesOn, type GoesOn } from './resting'
import { fileFinder } from './file-finder'
import { remoteMentions } from './mentions'
import { nativeAccess } from './native-chat'
import { phoneNames, projectIds, sessionIds } from './phone-ids'
import { chatWork } from './chat-work'
import { pullLinks } from './pull-links'
import { pullSessionAccess } from './pull-sessions'
import { projectSwitcher } from './projects'
import { withSessions } from './mentioned-sessions'
import { withPages } from './page-cards'
import { remotePages } from './pages'
import { remotePulls } from './pulls'
import { remoteReading } from './reading'
import type { NativeItem, RemoteSources } from './sources'
import { remoteStarts } from './starts'
import { terminalAccess } from './terminal'
import { remoteSessions, type RemoteTarget } from './visible-sessions'
import { waitingMessages } from './waiting-messages'
import { startWaiting } from './waiting-start'
import { chatWakes, type Wakes } from './wakes'

export function directory(
  sessions: NativeSessions,
  sources: RemoteSources,
  publisher: IdeaPublisher,
  current: () => boolean,
  gate?: ContextGate
): RemoteChat & Disposable & { wakes: Wakes } {
  const { now } = sources.clock
  const waiting = waitingMessages()
  /** Auch ein beendeter Chat, für den noch eine Nachricht wartet, bleibt stehen, bis der Nutzer über sie entscheidet. */
  const stays: GoesOn = (item) => waiting.has(item) || goesOn(item, sources.wakes)
  const remote = remoteSessions(sessions, sources, stays)
  const reading = remoteReading(sessions, sources, remote, stays)
  const terminal = terminalAccess(sources, (session, environment) => reading.read({ session, environment, open: true }))
  const nameOf = phoneNames(sources.phoneKey.read())
  const { idOf, knownId, targetOf, keepOnly } = sessionIds(nameOf)
  const projects = projectIds(remote, current, nameOf)
  const readsImages = imageModels(sources.clock)
  const arrivals = remoteArrivals()
  const links = linkedChats(sessions, sources)
  const finder = fileFinder(sources.mentions.files)
  const mentions = remoteMentions({
    ...{ places: sources.mentions, finder, idOf, now },
    collect: async () => (await remote.collect()).values()
  })
  sources.shared?.(() => (current() ? { messageWaits: waiting.any } : undefined))
  const sessionOf = (id: string) => targetOf(id)?.session
  const favorites = remoteFavorites(sources.favorites, sessionOf, current)
  const groups = groupAccess(sources.groups, sessionOf, current)
  const order = remoteOrder(sources.order, sessionOf, current)
  /**
   * Die Zeile der Session. An einem nativen Chat steht, woraus er entstand, auch wenn sein Projekt zu ist: Sonst stünden
   * dessen Chats flach da und sprängen beim Öffnen um (216). Die Kennung des Projekts hat nur ein offenes.
   */
  function ownRow(target: RemoteTarget): RemoteRow {
    const favorite = favorites.has(target.session) && { favorite: true as const }
    const group = groups.of(target.session)
    const row = { ...rowOf(idOf(target), target, now()), ...favorite, ...(group !== undefined && { group }) }
    if (target.session.kind !== 'native') return row
    const projectId = target.open ? projects.idOf(target.environment.path) : undefined
    const item = target.open ? chatAt(target) : undefined
    const waits = item && { ...waiting.countOf(item), status: waiting.statusOf(item, row.status) }
    const origins = (target.origins ?? []).flatMap(({ sessionId, turn }) => {
      const session = knownId({ ...target.session, id: sessionId })
      return session === undefined ? [] : [{ session, ...(turn !== undefined && { turn }) }]
    })
    return { ...row, ...waits, ...(projectId !== undefined && { projectId }), ...(origins.length && { origins }) }
  }
  /** Diese Sessions des Projekts, auch unter einer früheren Kennung; nur, was das Handy schon kennt. */
  const chatsOf = (root: AbsolutePath, named: readonly string[]): string[] =>
    sessions.overview
      .list(root)
      .sessions.flatMap((session) =>
        [session.id, ...(session.replaces ?? [])].some((id) => named.includes(id)) ? (knownId(session) ?? []) : []
      )
  /** Die Zeile einer eben begonnenen Session, damit das Handy sie öffnet, ohne auf die Liste zu warten. */
  function begun(environment: OpenEnvironment, sessionId: SessionId): RemoteRow | undefined {
    const session = sessions.overview.list(environment.path).sessions.find(({ id }) => id === sessionId)
    const target = session && remote.chatOf(environment, true, session)
    return target && ownRow(target)
  }
  /** Nur dann darf vom Handy etwas ankommen: Die Freigabe läuft, und das Projekt der Session hat ein Fenster. */
  function writable({ open, environment }: RemoteTarget) {
    return open && current() && remote.isOpen(environment.path)
  }
  /** Die Chats des Projekts, der wievielte jeder ist: Der Speicher behält die Folge, in der sie entstanden. */
  function bornIn(root: AbsolutePath): Map<string, number> {
    const all = sessions.relations(root)
    return new Map('reason' in all ? [] : all.value.map((entry, at) => [entry.conversation.snapshot.sessionId, at]))
  }
  async function list() {
    const forgetMissing = keepOnly()
    const found = await remote.collect()
    if (!current()) return []
    forgetMissing(found)
    const targets = inOrder([...found.values()])
    const linked = await pullsOf(targets)
    if (!current()) return []
    // Erst jede kennen: Eine Zeile nennt andere.
    targets.forEach(idOf)
    const roots = new Set(targets.filter(({ origins }) => origins).map(({ environment }) => environment.path))
    const places = new Map([...roots].map((path) => [path, bornIn(path)]))
    const rankOf = order.placesOf(targets.map(({ session }) => session))
    return targets.map((target) => {
      const pull = linked.get(target)
      const rank = rankOf(target.session)
      const nth = target.origins && places.get(target.environment.path)?.get(target.session.id)
      return {
        ...ownRow(target),
        ...(nth !== undefined && { nth }),
        ...(rank !== undefined && { rank }),
        ...(pull && { pull })
      }
    })
  }
  /** Die Session, an die eine Eingabe geht, oder warum es sie dafür nicht gibt. */
  function select(id: string, authorized = () => true) {
    const target = targetOf(id)
    if (!target) return { reason: 'gone' } as const
    if (!writable(target)) return { reason: current() ? 'closed' : 'gone' } as const
    const { session, environment } = target
    function valid() {
      const latest = targetOf(id)
      return authorized() && !!latest && writable(latest) && latest.environment.path === environment.path
    }
    if (session.kind !== 'native') return terminal(session, environment, valid)
    const find = () => sessions.find(environment.path, session.id)
    const found = find()
    // Ein Chat im Gesprächsbaum und der einer Idee gehen auch nach ihrem Ende weiter, etwa nach einem Neustart der App.
    const over = (item: NativeItem) => item.snapshot.phase === 'ended' && !stays(item)
    if ('reason' in found || over(found.value)) return { reason: 'gone' } as const
    return nativeAccess(
      sessions,
      found.value,
      () => {
        if (!valid()) return false
        const latest = find()
        return 'value' in latest && latest.value === found.value && !over(latest.value)
      },
      {
        ...sources,
        publisher,
        readsImages,
        arrivals,
        waiting,
        wakes,
        links,
        mentions,
        goesOn: stays,
        held: () => pullSessions.isHeld(target),
        authorized: () => current() && authorized()
      },
      gate
    )
  }
  function readable(id: string) {
    const chosen = select(id)
    return 'reason' in chosen ? undefined : chosen
  }
  function chatAt({ session, environment }: Pick<RemoteTarget, 'session' | 'environment'>): NativeItem | undefined {
    if (session.kind !== 'native') return
    const found = sessions.find(environment.path, session.id)
    return 'value' in found ? found.value : undefined
  }
  function chatOf(id: string): NativeItem | undefined {
    const target = targetOf(id)
    return target && writable(target) ? chatAt(target) : undefined
  }
  const onlyIdea = (item: NativeItem | undefined) => (item?.entry.idea ? item : undefined)
  const pulls = remotePulls({
    source: sources.pulls,
    handover: sources.pullHandover,
    async renewed({ root, number }) {
      for (const session of sessions.overview.list(root).sessions) {
        const item = chatAt({ session, environment: { path: root, name: '' } })
        const pull = item?.entry.idea?.pull
        if (item && pull && pull.number === number) return publisher.renew(item, pull)
      }
      return undefined
    },
    handToAutopilot: (target, work) => pullSessions.handToAutopilot(target, work),
    worked: (target) => pullSessions.worked(target),
    remote,
    current,
    nameOf,
    now
  })
  const workOf = chatWork({ source: () => sources.pullSessions(), pulls })
  const pullsOf = pullLinks({
    source: () => sources.pullSessions(),
    sessions,
    rowsIn: pulls.rowsIn,
    platform: sources.pathPlatform,
    now
  })
  const pages = remotePages({
    ...{ source: sources.agentPages, files: sources.files, events: sources.events },
    ...{ remote, projects, pullsIn: pulls.rowsIn, current, now },
    linkedTo: async (root, ticket) => chatsOf(root, await sources.links.places.ticketSessions(root, ticket))
  })
  /** Der Verlauf mit den Karten der Berichte, die der Agent dieses Chats anlegte (143). */
  async function carded(target: RemoteTarget, history: RemoteHistory): Promise<RemoteHistory> {
    const item = target.open ? chatAt(target) : undefined
    const shown = withSessions(history, ({ id }) => knownId({ kind: 'native', id }) ?? knownId({ id }))
    if (!item) return shown
    return withPages(shown, item, await pages.ofChat(target.environment, target.session.id), sources.promptText)
  }
  const pullSessions = pullSessionAccess({
    sources,
    sessions,
    remote,
    targetOf: pulls.targetOf,
    at: pulls.at,
    handedIn: pulls.handedIn,
    idOf,
    projectOf: projects.idOf
  })
  const wakes = chatWakes({
    store: sources.wakes,
    sources,
    current,
    find(session) {
      for (const { path } of remote.openProjects()) {
        const found = sessions.find(path, session as SessionId)
        if ('value' in found) return found.value
      }
      return undefined
    },
    waits: waiting.has,
    linksOf: links.known,
    onLinked: sources.links.marks.onSaved,
    starter(item, prompt, woken) {
      const { environment } = item.entry
      const session = sessions.overview.list(environment).sessions.find(({ id }) => id === item.snapshot.sessionId)
      const open = () => current() && remote.isOpen(environment)
      return startWaiting(item, {
        ...{ sessions, prompt, woken, gate, promptText: sources.promptText, attached: undefined },
        ...{ current: open, authorized: open, mayStart: () => true },
        held: async () =>
          !!session && pullSessions.isHeld({ environment: { path: environment, name: '' }, open: true, session })
      })
    }
  })
  const projectsChanged = sessions.overview.onChanged(wakes.sync)
  wakes.sync()
  const starts = remoteStarts({
    sessions,
    sources,
    remote,
    projects,
    mentions,
    current,
    gate,
    begun,
    continued: remoteContinuation(sources, remote, targetOf),
    branched: remoteBranches(sessions, sources.promptText, targetOf),
    folderOf: (id) => folderOf(sessions, targetOf(id)),
    besideOf(id) {
      const target = targetOf(id)
      return target && pullSessions.beside(target)
    },
    inPull: pullSessions.startIn
  })
  async function readNow(id: string): Promise<RemoteView | undefined> {
    const target = targetOf(id)
    const view = await (target?.open === false ? reading.read(target) : readable(id)?.read())
    if (target && view?.history) view.history = await carded(target, view.history)
    if (!target || !view || !continuable(target, view)) return view
    const project = projects.idOf(target.environment.path)
    return project === undefined ? view : { ...view, continueIn: project }
  }
  async function read(id: string) {
    if (!current()) return
    const view = await readNow(id)
    if (view || !targetOf(id)) return current() ? view : undefined
    // Das Projekt kann inzwischen auf- oder zugegangen sein: Die Session behält ihre Kennung.
    await list()
    return current() ? readNow(id) : undefined
  }
  return {
    wakes,
    id: 'minimap-app:' + sources.profile,
    current,
    list,
    read,
    async earlier(id, before) {
      const target = targetOf(id)
      const page = target && current() ? await reading.earlier(target, before) : undefined
      const shown = target && page && (await carded(target, page))
      // Trennen oder Ausblenden gilt auch, während gelesen wird.
      return current() && targetOf(id) ? shown : undefined
    },
    async image(id, turn, index) {
      const target = targetOf(id)
      const shown = target && current() ? await reading.image(target, turn, index) : undefined
      return current() && targetOf(id) ? shown : undefined
    },
    async find(scope, query) {
      const target = 'session' in scope ? targetOf(scope.session) : undefined
      const root =
        'session' in scope ? target?.open && target.environment.path : projects.projectOf(scope.project)?.path
      if (!root || !current() || !remote.isOpen(root)) return undefined
      const found = await mentions.find(root, query)
      return current() && remote.isOpen(root) ? found : undefined
    },
    projects: projectSwitcher({ sources, remote, projects, current }),
    groups: groups.access,
    update: () => sources.updateNews?.() ?? {},
    starts,
    ideas: remoteIdeas(publisher, (id) => onlyIdea(chatOf(id)), chatOf),
    works: chatPublisher({
      sessions,
      port: sources.publishWork,
      find: chatOf,
      workOf: async (id) => {
        const target = targetOf(id)
        return target && workOf(target, await sources.branchOf?.(target.session.cwd))
      },
      // Der Abgleich verknüpft ihn über seinen Branch mit dem Chat.
      created: () => void pulls.sync()
    }),
    abouts: remoteAbouts({
      ...{ sources, targetOf, chatAt, chatsOf, links, sessions, current, now },
      pagesOf: async ({ environment, session }) =>
        (await pages.ofChat(environment, session.id)).map(({ page }) => page),
      workOf
    }),
    pulls: {
      available: pulls.available,
      list: pulls.list,
      waiting: pulls.waiting,
      sync: pulls.sync,
      read: pulls.read,
      readAtOnce: pulls.readAtOnce,
      sessions: pullSessions.list,
      hand: pulls.hand
    },
    inbox: remoteInbox({ source: sources.inboxChats, remote, projects, current, now }),
    agents: remoteAgents({ source: sources.agentProfiles, remote, projects, current }),
    pages,
    dispose() {
      projectsChanged.dispose()
      waiting.dispose()
      wakes.dispose()
      finder.dispose()
    },
    watch(id, changed) {
      const target = targetOf(id)
      if (target) {
        if (target.session.kind === 'native') {
          const found = sessions.find(target.environment.path, target.session.id)
          if ('value' in found) {
            const parts = [
              found.value.subscribe(changed, changed),
              publisher.onChanged(changed),
              waiting.onChanged(changed),
              wakes.onChanged(changed),
              pages.onChanged(changed)
            ]
            return { dispose: () => parts.forEach((part) => part.dispose()) }
          }
        } else {
          const listener = sources.terminals.observeOutput(target.session.id, changed)
          if (listener) return listener
        }
      }
      const native = sessions.overview.onChanged(changed)
      const other = sources.list.onListed(changed)
      const parts = [native, other, ...[favorites, groups, order, waiting].map((own) => own.onChanged(changed))]
      return { dispose: () => parts.forEach((part) => part.dispose()) }
    },
    async act(input, authorized, sender) {
      if (input.decision === 'favorite') return favorites.mark(input, authorized)
      if (input.decision === 'move') return order.move(input, authorized)
      const chosen = select(input.id, authorized)
      return 'reason' in chosen ? chosen : chosen.act(input, sender)
    },
    async send(id, prompt, sequence, authorized, mayStart, attached, request, sender) {
      const target = targetOf(id)
      if (target?.open && (await pullSessions.isHeld(target))) return { reason: 'handed' }
      const chosen = select(id, authorized)
      return 'reason' in chosen ? chosen : chosen.send(prompt, sequence, mayStart, attached, request, sender)
    }
  }
}
