/**
 * Was gerade zu sehen ist, als Verweis für den Agenten (remote-control/291): Seite, geöffneter Eintrag, Filter und
 * Sortierung. Aus dem Weg (`route.ts`) gelesen, nie aus dem Gezeigten: So kommt kein Text aus Chats, Entwürfen oder
 * Suchfeldern mit. Ein neuer Chat zählt als das, worüber er liegt.
 */
import type { PhoneView, ViewPlace } from '../../../../shared/sessions/minimap-view'
import type { RemoteProject } from '../../../../shared/remote'
import type { Route } from '../route'
import type { ChatOrder } from '../sessions/session-groups'
import type { PullFilter } from '../pulls/pull-list'

export interface Seen {
  route: Route
  /** Titel des geöffneten Features und Agenten; der Weg kennt nur ihre Kennung. */
  titles: { feature?: string | undefined; agent?: string | undefined }
  filter: PullFilter
  order: ChatOrder
  /** Das gewählte Projekt, leer ohne eines. */
  chosen: string
  projects: readonly Pick<RemoteProject, 'id' | 'name'>[]
}
/** Die Wörter, mit denen die Ansicht am Eingabefeld steht. */
export interface ViewWords {
  page: Record<ViewPlace['page'], string>
  tab: (tab: string) => string
  stage: (stage: NonNullable<NonNullable<ViewPlace['filter']>['stage']>) => string
  waiting: string
  features: string
  filtered: (page: string, by: string) => string
}

type Item = NonNullable<ViewPlace['item']>
interface Spot {
  place: ViewPlace
  /** Wozu es gehört: Name, bei einer Session und einem Agenten auch die Kennung. */
  project?: { id?: string | undefined; name: string }
}

const TITLE = 300
const item = (kind: Item['kind'], id: string, title: string): Item => ({
  ...{ kind, id },
  title: title.trim().slice(0, TITLE) || id.slice(0, TITLE)
})
const itemPages = { ticket: 'ticket', feature: 'feature', epic: 'ticket' } as const

/** Was über der Session, dem Backlog oder dem Haus aufging: ein Bericht, sein Ticket oder ein verknüpfter Eintrag. */
function spotAbove({ page, ticket, link, session }: Route): Spot | undefined {
  if (page) {
    const project = { name: page.project }
    if (ticket) return { place: { page: 'ticket', item: item('ticket', ticket, ticket) }, project }
    return { place: { page: 'report', item: item('report', page.id, page.title) }, project }
  }
  if (!link || !(link.kind in itemPages)) return undefined
  const kind = link.kind as keyof typeof itemPages
  const project = session && { id: session.projectId, name: session.project }
  return { place: { page: itemPages[kind], item: item(kind, link.id, link.id) }, ...(project && { project }) }
}

function spotOfSession({ map, draft }: Route, session: NonNullable<Route['session']>): Spot {
  const place = { page: map ? 'mindmap' : 'session', item: item('session', session.id, session.title) } as const
  const project = { id: session.projectId, name: session.project }
  return { place: { ...place, ...(draft && !map && { tab: 'draft' }) }, project }
}

function spotOfPull({ part }: Route, { id, title, number, branch, project }: NonNullable<Route['pull']>): Spot {
  const own = {
    ...item('pull-request', id, title),
    ...(number !== undefined && { number }),
    ...(branch && branch.length <= TITLE && { branch })
  }
  return { place: { page: 'pull', tab: part ?? 'overview', item: own }, project: { name: project } }
}

/** In den Einstellungen: ein Agent, ihre Liste, die Checks oder die Berichte. */
function spotOfSettings({ route: { agent, agents, checks, pages }, titles, projects }: Seen): Spot | undefined {
  if (agent?.id !== undefined) {
    const name = projects.find(({ id }) => id === agent.project)?.name ?? agent.project
    const place = { page: 'agent', item: item('agent', agent.id, titles.agent ?? agent.id) } as const
    return { place, project: { id: agent.project, name } }
  }
  if (agents) return { place: { page: 'agents' } }
  if (checks) return { place: { page: 'checks' } }
  return pages ? { place: { page: 'reports' } } : undefined
}

function spotOpened(seen: Seen): Spot | undefined {
  const { route, titles } = seen
  const { session, inbox, pull, feature } = route
  if (session) return spotOfSession(route, session)
  const settings = spotOfSettings(seen)
  if (settings) return settings
  if (inbox)
    return {
      place: { page: 'conversation', item: item('conversation', inbox.id, inbox.title) },
      project: { name: inbox.project }
    }
  if (pull) return spotOfPull(route, pull)
  if (feature)
    return {
      place: { page: 'feature', item: item('feature', feature.id, titles.feature ?? feature.id) },
      project: { name: feature.project }
    }
  return undefined
}

function backlogPlace({ waiting, stage, view, sort }: PullFilter): ViewPlace {
  // Unter „Features“ gelten Stufe und Sortierung nicht.
  if (view) return { page: 'backlog', filter: { features: true } }
  const filter = { ...(waiting && { waiting }), ...(stage && { stage }) }
  return { page: 'backlog', ...((waiting || stage) && { filter }), sort }
}

function spotOf(seen: Seen): Spot {
  const { route, filter, order, chosen } = seen
  const opened = spotAbove(route) ?? spotOpened(seen)
  if (opened) return opened
  const project = chosen ? { project: { name: chosen } } : {}
  if (route.tab === 'pulls') return { place: backlogPlace(filter), ...project }
  if (route.tab === 'chats') return { place: { page: 'chats', ...order }, ...project }
  if (route.tab === 'inbox') return { place: { page: 'inbox' }, ...project }
  return { place: { page: route.tab === 'device' ? 'settings' : 'home' } }
}

/** Mit einem Wort, was mitgeht: „Backlog, gefiltert nach Review“ oder „Backlog · Suche bauen · Prüfungen“. */
function titleOf({ page, item: shown, tab, filter }: ViewPlace, words: ViewWords): string {
  const name = words.page[page]
  if (shown) return [name, shown.title, tab && tab !== 'overview' && words.tab(tab)].filter(Boolean).join(' · ')
  if (filter?.features) return `${name} · ${words.features}`
  const by = [filter?.waiting && words.waiting, filter?.stage && words.stage(filter.stage)].filter(Boolean).join(', ')
  return by ? words.filtered(name, by) : name
}

export function ownView(seen: Seen, words: ViewWords, at: number): PhoneView {
  const { place, project } = spotOf(seen)
  /** Heißen mehrere offene so, ist nicht sicher, welches es ist. */
  const same = seen.projects.filter(({ name }) => name === project?.name)
  const id = project?.id ?? (same.length === 1 ? same[0]!.id : undefined)
  return {
    ...place,
    title: titleOf(place, words),
    ...(project && { project: { name: project.name, ...(id !== undefined && { id }) } }),
    at
  }
}
