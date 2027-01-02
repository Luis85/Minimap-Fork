/** Die Wege zwischen Session, neuem Chat und Pull Request: was übereinander aufgeht und wohin „Zurück“ führt. */
import { computed, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { RemoteInboxRow } from '../../../../shared/remote/inbox'
import type { RemotePageLink } from '../../../../shared/remote/page-link'
import type { RemotePageRow } from '../../../../shared/remote/page-row'
import type { RemotePull } from '../../../../shared/remote/pulls'
import type { LinkRef } from '../../../../shared/sessions/chat-links'
import type { AgentPlace, MenuStep, Picture, Route } from '../route'
import { useCheckWays } from './use-check-ways'
import type { useRoute } from './use-route'
import { useNotice } from './use-notice'
import { useSuggestion } from './use-suggestion'
import { createRow } from './use-view-focus'

interface Ways extends Pick<ReturnType<typeof useRoute>, 'route' | 'trail'> {
  /** Ohne Fokussprung. */
  move: ReturnType<typeof useRoute>['go']
  /** `from`: die Kennung der Zeile, zu der es zurückgeht. */
  go: (next: Route, from?: string, over?: boolean) => void
  /** Nicht abgeschickte Nachrichten, je Session und je Formular. */
  drafts: Map<string, string>
  orders: Map<string, string>
  /** Die Sessions der Liste. */
  rows: Readonly<Ref<readonly RemoteRow[] | undefined>>
  /** Die Pull Requests, die das Backlog kennt. */
  pulls: Readonly<Ref<readonly RemotePull[] | undefined>>
  /** Die Unterhaltungen der Inbox. */
  letters: Readonly<Ref<readonly RemoteInboxRow[] | undefined>>
}

export function useWays({ route, trail, move, go, drafts, orders, rows, pulls, letters }: Ways) {
  const { suggest, withdraw } = useSuggestion()
  /** Woher man eine Session öffnete: der Pull Request oder die Liste. */
  function origin(): Route {
    const { tab, feature, pull, part, unfolded } = route.value
    const shown = { ...(part && { part }), ...(unfolded && { unfolded }) }
    return { tab, ...(feature && { feature }), ...(pull && { pull, ...shown }) }
  }
  /** Was am Geöffneten zu sehen ist; der Weg dorthin bleibt derselbe. */
  function show({ part, draft }: Pick<Route, 'part' | 'draft'>): void {
    const { part: _part, draft: _draft, ...rest } = route.value
    move({ ...rest, ...(part && { part }), ...(draft && { draft }) })
  }
  /** Die Liste der Tickets am Pull Request. */
  function unfold(on: boolean): void {
    const { unfolded: _unfolded, ...rest } = route.value
    move({ ...rest, ...(on && { unfolded: true }) })
  }
  const showDraft = (on: boolean): void => show(on ? { draft: true } : {})
  /** Das Blatt mit mehr zur Session; den Fokus setzt es selbst. */
  function showAbout(on: boolean): void {
    const { about: _about, ...rest } = route.value
    move({ ...rest, ...(on && { about: true }) })
  }
  /** Das Menü der Session statt ihres Blatts; ohne Schritt geht es zu. */
  function showMenu(step: MenuStep | undefined): void {
    const { about: _about, menu: _menu, ...rest } = route.value
    move({ ...rest, ...(step && { menu: step }) })
  }
  /** Der gewählte Reiter des Pull Requests. */
  const part = computed(() => route.value.part ?? 'overview')
  /** Zurück zu dem, worüber das Formular liegt. */
  function closeForm(): void {
    const { session, pull, feature } = route.value
    go({ ...origin(), ...(session && { session }) }, session || pull || feature ? undefined : createRow)
  }
  /** Der Pull Request einer Session; bis ihn jemand gelesen hat (`known`: die Session selbst), öffnet sich nur die Liste. */
  function openPull(project: string, number: number | undefined, known?: RemotePull, spot?: string): void {
    const pull = known ?? pulls.value?.find((item) => item.number === number && item.project === project)
    // Aus dem Menü heraus nimmt er dessen Platz ein: „Zurück“ führt in den Chat.
    if (pull) go({ tab: 'pulls', pull, ...(spot !== undefined && { spot }) }, undefined, !route.value.menu)
    else go({ tab: 'pulls' })
  }
  /** Zurück in das Gespräch oder den Bericht, aus dem er aufging, in sein Feature, sonst in die Liste. */
  function closePull(id: string): void {
    const { feature } = route.value
    if (feature) return go({ tab: 'pulls', feature }, id)
    const { routes, index } = trail.value
    const under = routes[index - 1]
    if (under?.page || (under?.session && !under.pull))
      go(under, route.value.spot ?? (under.page && `#${route.value.pull?.number}`))
    // Unter Features steht derselbe vielleicht mehrmals; `spot` nennt die Zeile, von der man kam.
    else go({ tab: 'pulls' }, route.value.spot ?? id)
  }
  /** Wartet die Session auf eine Antwort, ist ihr Eingabefeld dafür da, nicht für den Vorschlag. */
  function openSession(row: RemoteRow, suggested?: string): void {
    go({ ...origin(), session: row })
    if (row.status !== 'needs-you') suggest(drafts, row.id, suggested)
  }
  /** Über dem, was gerade offen ist; „Zurück“ führt wieder dorthin. */
  const openAside = (row: RemoteRow): void => go({ tab: 'chats', session: row, aside: true }, undefined, true)
  function closeSession(id: string): void {
    const { routes, index } = trail.value
    const under = routes[index - 1]
    if (route.value.aside && under) go(under)
    else go(origin(), id)
  }
  /** Die nächste Session, die wartet. */
  const openNext = (row: RemoteRow): void => go({ tab: 'chats', session: row })
  /** Die Mindmap eines Gesprächs, bei diesem Chat; über einem Ticket bleibt dieses darunter offen. */
  function openMap(row: RemoteRow): void {
    const { ticket, link } = route.value
    go({ ...origin(), session: row, map: true }, undefined, !!(ticket || link))
  }
  /** Ein anderer Chat der offenen Mindmap wird aktiv; der Fokus bleibt auf seinem Knoten. */
  const activate = (row: RemoteRow): void => move({ ...route.value, session: row })
  /** Zurück zum Pull Request oder Ticket, von dem aus sie aufging, sonst in ihren Chat. */
  function closeMap(): void {
    const { session } = route.value
    const { routes, index } = trail.value
    const under = routes[index - 1]
    if (under?.ticket || under?.link || (under?.pull && !under.session)) go(under)
    else go({ ...origin(), ...(session && { session }) })
  }
  /** Ein Vorschlag für das Eingabefeld eines Pull Requests. */
  const suggestStart = (pull: string, text: string): void => suggest(orders, pull, text)
  const openInbox = (row: RemoteInboxRow): void => go({ tab: 'inbox', inbox: row })
  /** Die Agenten stehen unter den Einstellungen. */
  const openAgents = (from?: string): void => go({ tab: 'device', agents: true }, from)
  const openAgent = (agent: AgentPlace): void => go({ tab: 'device', agents: true, agent })
  const ofChecks = useCheckWays({ route, go, propose: (text) => suggest(orders, '', text) })
  const openPages = (): void => go({ tab: 'home', pages: true })
  /** Ein Bericht über dem Gespräch oder der Liste, aus der er aufgeht; `from`: die Zeile, wenn nicht seine eigene. */
  const openPage = (page: RemotePageRow, from?: string): void =>
    go({ ...route.value, page, ...(from !== undefined && { pageFrom: from }) })
  /** Zurück zu dem, worüber er liegt. */
  function closePage(): void {
    const { page, pageFrom, ticket: _ticket, ...under } = route.value
    go(under, pageFrom ?? page?.id)
  }
  const openTicket = (ticket: string): void => go({ ...route.value, ticket })
  function closeTicket(): void {
    const { ticket, ...under } = route.value
    go(under, ticket)
  }
  const openLink = (link: LinkRef, spot?: string): void =>
    go({ ...route.value, link, ...(spot !== undefined && { spot }) })
  /** Ein Verweis aus einem Bericht oder, mit `from`, aus einem Chat. */
  function openReference(to: RemotePageLink, from?: string): void {
    if (to.kind === 'pull') openPull(to.pull.project, to.pull.number, to.pull, from)
    else if (from === undefined) openTicket(to.ticket)
    else openLink({ kind: 'ticket', id: to.ticket }, from)
  }
  /** Darunter liegt wieder das Blatt, das den Fokus selbst setzt, oder die Stelle im Chat. */
  function closeLink(): void {
    const { link: _link, spot, ...under } = route.value
    const { routes, index } = trail.value
    const before = routes[index - 1]
    // Von der Seite eines Agenten aus lag die Session nie darunter (536).
    if (before && before.session?.id !== under.session?.id) go(before)
    else if (spot === undefined) move(under)
    else go(under, spot)
  }
  /** Ein gesendetes Bild groß; der Verlauf darunter bleibt, wo er ist, und den Fokus setzt es selbst. */
  const openPicture = (picture: Picture): void => move({ ...route.value, picture })
  function closePicture(): void {
    const { picture: _picture, ...under } = route.value
    move(under)
  }
  useNotice({
    rows,
    pulls,
    letters,
    showPulls: () => go({ tab: 'pulls' }),
    openSession: openNext,
    openPull: (pull) => go({ tab: 'pulls', pull }),
    openInbox
  })
  return {
    origin,
    show,
    unfold,
    showDraft,
    showAbout,
    showMenu,
    part,
    closeForm,
    openPull,
    closePull,
    openSession,
    openAside,
    closeSession,
    openNext,
    openMap,
    activate,
    closeMap,
    suggestStart,
    openInbox,
    ofChecks,
    openAgents,
    openAgent,
    openPages,
    openPage,
    closePage,
    openTicket,
    closeTicket,
    openLink,
    openReference,
    closeLink,
    openPicture,
    closePicture,
    withdraw
  }
}
