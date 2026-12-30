/** Die eigene Ansicht an einer Nachricht (remote-control/291): festhalten, was gerade zu sehen ist, und dorthin zurück. */
import { inject, provide, type InjectionKey } from 'vue'
import type { FindScope } from '../../../../shared/remote/mentions'
import type { PhoneView, ViewPlace } from '../../../../shared/sessions/minimap-view'
import { usePrMessages } from '../../composables/use-pr-messages'
import { listPages } from '../api/pages'
import { ownView, type ViewWords } from '../composer/own-view'
import { storedOrder } from '../defaults-store'
import { pullTabWord } from '../pulls/pull-words'
import { pullTabs, type PullTab } from '../route'
import { treeSorts } from '../tree-list'
import { useConnection } from './use-connection'
import { useRemoteText } from './use-remote-text'
import type { usePhone } from './use-phone'

type Phone = Pick<
  ReturnType<typeof usePhone>,
  'navigation' | 'opened' | 'project' | 'projects' | 'sessions' | 'backlog' | 'inbox' | 'agents'
>
type Way = () => void
type ItemKind = NonNullable<ViewPlace['item']>['kind']

function createOwnView({ navigation, opened, project, projects, sessions, backlog, inbox, agents }: Phone) {
  const t = useRemoteText()
  const pr = usePrMessages()
  const { send } = useConnection()

  function words(): ViewWords {
    const { tabs, tree, mentions, pulls, reports, agents: team, checks, linked } = t.value
    const { stages } = pr.value.pullRequests
    return {
      page: {
        ...{ home: tabs.home, backlog: tabs.pulls, feature: tabs.pulls, pull: tabs.pulls, chats: tabs.chats },
        ...{ session: tabs.chats, mindmap: tree.map, inbox: tabs.inbox, conversation: tabs.inbox },
        ...{ reports: reports.title, report: reports.title, ticket: linked.kinds.ticket },
        ...{ agents: team.title, agent: team.title, checks: checks.title },
        settings: tabs.device
      },
      tab: (tab) => (isPart(tab) ? pullTabWord(tab, pr.value.pullRequests) : mentions.view.draft),
      stage: (stage) => (stage === 'done' ? pulls.filter.done : stages[stage]),
      waiting: pulls.filter.waiting,
      features: pulls.views.features,
      filtered: mentions.view.filtered
    }
  }

  /** Was jetzt zu sehen ist. Danach ändert es sich nicht mehr, auch wenn jemand weiterblättert. */
  function read(): PhoneView {
    const { agent, feature } = navigation.route.value
    const team = agent && agents.projects.value?.find(({ id }) => id === agent.project)?.team
    const titles = {
      feature: feature && opened.feature.value?.title,
      agent: team?.agents.find(({ id }) => id === agent?.id)?.name
    }
    const route = {
      ...navigation.route.value,
      ...(opened.session.value && { session: opened.session.value }),
      ...(opened.pull.value && { pull: opened.pull.value })
    }
    const seen = { route, titles, filter: backlog.filter.value, order: storedOrder(), chosen: project.value }
    return ownView({ ...seen, projects: projects.open.value }, words(), Date.now())
  }

  /** Das Projekt, dem eine Nachricht von hier gilt. */
  const projectOf = (scope: FindScope): string | undefined =>
    'project' in scope ? scope.project : sessions.rows.value?.find(({ id }) => id === scope.session)?.projectId
  /** Die Ansicht liegt in einem anderen Projekt als der Chat, oder es ist nicht sicher dasselbe. */
  const isForeign = ({ project: shown }: PhoneView, scope: FindScope): boolean =>
    !!shown && (shown.id === undefined || shown.id !== projectOf(scope))

  function toBacklog({ filter = {}, sort }: ViewPlace): void {
    const { stage, waiting, features } = filter
    const { waiting: _waiting, stage: _stage, view: _view, ...rest } = backlog.filter.value
    backlog.choose({
      ...rest,
      ...(waiting && { waiting }),
      ...(stage && { stage }),
      ...(features && { view: 'features' }),
      sort: treeSorts.find((one) => one === sort) ?? rest.sort
    })
    navigation.go({ tab: 'pulls' })
  }
  async function toReport(id: string): Promise<void> {
    const list = await listPages(send)
    const row = 'reason' in list ? undefined : list.rows.find((one) => one.id === id)
    if (row) navigation.openPage(row)
    else navigation.openPages()
  }

  function toSession(id: string, { page }: ViewPlace): Way | undefined {
    const row = sessions.rows.value?.find((one) => one.id === id)
    return row && (() => (page === 'mindmap' ? navigation.openMap(row) : navigation.openSession(row)))
  }
  function toPull(id: string, { tab }: ViewPlace): Way | undefined {
    const pull = backlog.list.value?.rows.find((one) => one.id === id)
    const part = tab !== undefined && isPart(tab) ? tab : undefined
    return pull && (() => navigation.go({ tab: 'pulls', pull, ...(part && { part }) }, undefined, true))
  }
  function toFeature(id: string): Way | undefined {
    const own = opened.session.value
    return own && (() => navigation.go({ tab: 'pulls', feature: { project: own.project, id } }, undefined, true))
  }
  function toConversation(id: string): Way | undefined {
    const row = inbox.rows.value?.find((one) => one.id === id)
    return row && (() => navigation.openInbox(row))
  }
  function toAgent(id: string): Way | undefined {
    const project = opened.session.value?.projectId
    return project === undefined ? undefined : () => navigation.openAgent({ project, id })
  }
  /** Der Weg zu einem Eintrag des Projekts, dessen Chat gerade offen ist; ohne einen gibt es ihn nicht mehr. */
  const itemWays: Record<ItemKind, (id: string, view: ViewPlace) => Way | undefined> = {
    session: toSession,
    'pull-request': toPull,
    feature: toFeature,
    ticket: (id) => () => navigation.openLink({ kind: 'ticket', id }),
    epic: (id) => () => navigation.openLink({ kind: 'epic', id }),
    report: (id) => () => void toReport(id),
    conversation: toConversation,
    agent: toAgent
  }
  /** Der Weg zu einer Ansicht aus dem Verlauf. */
  function wayTo(view: ViewPlace): Way | undefined {
    const { page, item } = view
    if (item) return item.id === undefined ? undefined : itemWays[item.kind](item.id, view)
    if (page === 'backlog') return () => toBacklog(view)
    if (page === 'agents') return () => navigation.openAgents()
    if (page === 'checks') return () => navigation.openChecks()
    if (page === 'reports') return navigation.openPages
    const tabs = { home: 'home', chats: 'chats', inbox: 'inbox', settings: 'device' } as const
    return page in tabs ? () => navigation.go({ tab: tabs[page as keyof typeof tabs] }) : undefined
  }
  return { read, isForeign, wayTo }
}
const isPart = (tab: string): tab is PullTab => pullTabs.some((one) => one === tab)

type OwnView = ReturnType<typeof createOwnView>
const key: InjectionKey<OwnView> = Symbol('own-view')
/** Einmal, mit der Handyseite. */
export const provideOwnView = (phone: Phone): void => provide(key, createOwnView(phone))
/** Fehlt nur, wo ein Eingabefeld für sich steht. */
export const useOwnView = (): OwnView | undefined => inject(key, undefined)
