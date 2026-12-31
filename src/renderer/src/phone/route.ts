import type { RemoteRow } from '../../../shared/remote'
import type { RemoteAccess } from '../../../shared/remote/checks'
import type { RemoteGrant } from '../../../shared/remote/grants'
import type { RemoteInboxRow } from '../../../shared/remote/inbox'
import type { RemotePageRow } from '../../../shared/remote/page-row'
import type { RemotePull } from '../../../shared/remote/pulls'
import type { LinkRef } from '../../../shared/sessions/chat-links'

/** Die Reiter am unteren Rand, in ihrer Reihenfolge; `home` ist die Wahl des Projekts. */
export const tabs = ['home', 'chats', 'pulls', 'inbox', 'device'] as const
export type Tab = (typeof tabs)[number]
/** Womit die Seite beginnt. */
export const home = (): Route => ({ tab: 'home' })

/** Das Menü einer Session (remote-control/260): die Liste oder ein Feld daraus. */
export const menuSteps = ['list', 'name', 'wake', 'daily', 'events', 'archive'] as const
export type MenuStep = (typeof menuSteps)[number]

/** Die Reiter eines Pull Requests. */
export const pullTabs = ['overview', 'changes', 'checks', 'discussion'] as const
export type PullTab = (typeof pullTabs)[number]

/** Wo das Handy steht: ein Reiter, bei Chats und Pull Requests auch das Geöffnete. Eine Session über einem Pull Request führt zurück zu ihm. */
export interface Route {
  tab: Tab
  session?: RemoteRow
  /** `session` ging über einer anderen Seite auf, vom verknüpften Eingabefeld aus: „Zurück“ führt wieder auf diese (remote-control/269). */
  aside?: true
  /** Ein neuer Chat steht offen, noch ohne Session. */
  form?: true
  /** Er beginnt als Idee; der Ort bleibt zu ändern. */
  idea?: true
  /** Der neue Chat setzt `session` fort. */
  from?: Continuation
  /** Die geöffnete Bitte um eine Freigabe, so wie sie beim Öffnen dastand. */
  grant?: RemoteGrant
  /** Bei `session` steht der Entwurf der Idee da statt des Gesprächs. */
  draft?: true
  /** Über `session` liegt die Mindmap ihres Gesprächs. */
  map?: true
  /** Über `session` liegt das Blatt mit mehr zu ihr (remote-control/221). */
  about?: true
  /** Über `session` liegt ihr Menü (remote-control/260). */
  menu?: MenuStep
  /** Das geöffnete Feature des Backlogs; über ihm liegen seine Arbeit und seine Chats (remote-control/326). */
  feature?: FeaturePlace
  /** Der geöffnete Pull Request. */
  pull?: RemotePull
  /** Sein Reiter; ohne die Übersicht. */
  part?: PullTab
  /** Die Liste seiner Tickets ist aufgeklappt (remote-control/532). */
  unfolded?: true
  /** Die geöffnete Unterhaltung der Inbox. */
  inbox?: RemoteInboxRow
  /** Die Agenten der offenen Projekte. */
  agents?: true
  /** Darüber einer von ihnen; ohne `id` ein neuer. */
  agent?: AgentPlace
  /** Die Checks der offenen Projekte (checks/14). */
  checks?: true
  /** Darüber oder über `pull` einer von ihnen. */
  check?: CheckPlace
  /** Über `check` sein Inhalt vor der Freigabe. */
  approving?: true
  /** Über `checks` die Bitte eines Agenten um Zugriff, so wie sie beim Öffnen dastand. */
  access?: RemoteAccess
  /** Die Berichte der offenen Projekte. */
  pages?: true
  /** Darüber, oder über der Session, aus der er kommt, einer von ihnen. */
  page?: RemotePageRow
  /** Die Zeile, zu der es von `page` zurückgeht; ohne sie seine eigene. */
  pageFrom?: string
  /** Die Stelle im Chat oder die Zeile unter „Features“, von der aus `pull` oder `link` aufging; „Zurück“ setzt den Fokus wieder dorthin. */
  spot?: string
  /** Über `page` ein Ticket, das er nennt: Bereich und Nummer. Über `pull` eines seiner Tickets: der Pfad im Projekt. */
  ticket?: string
  /** Über `session` das Ticket, Feature oder Epic, das sie verknüpft hat (remote-control/238). */
  link?: LinkRef
  /** Über `session` ein gesendetes Bild (remote-control/227). */
  picture?: Picture
}

/** Das `index`-te (ab 0) von `count` Bildern an der Nachricht, mit der der Auftrag `turn` begann. */
export interface Picture {
  turn: string
  index: number
  count: number
}

/** Ein Feature und der Name seines Projekts. */
interface FeaturePlace {
  project: string
  id: string
}

/** Ein Agent und die Kennung seines Projekts. */
export interface AgentPlace {
  project: string
  id?: string
}

/** Ein Check und die Kennung seines Projekts; `pull`: Er gehört nur zu diesem Pull Request, über dem er liegt (checks/23). */
export interface CheckPlace {
  project: string
  name: string
  pull?: string
  /** Sein Dokument in diesem Commit (checks/24), über dem Pull Request, der ihn gerade zeigt. */
  commit?: string
}

/** Woraus ein neuer Chat entsteht: aus einer Session (remote-control/11) oder in einem Pull Request. */
export interface Continuation {
  /** Die Kennung seines Projekts; nur dort geht es weiter. */
  projectId: string
}

/**
 * Wie viel übereinander offen ist. Die Projektauswahl ist der Boden, über ihr liegen die Chats, über ihnen ein anderer
 * Reiter, darauf eine Session, ein neuer Chat und die Mindmap. So führt „Zurück“ erst zur Liste und zu den Projekten,
 * bevor es die Seite verlässt.
 */
export const depthOf = (route: Route): number =>
  [
    route.tab !== 'home',
    route.tab !== 'home' && route.tab !== 'chats',
    route.grant,
    route.feature,
    route.pull,
    route.session,
    route.form,
    route.map,
    route.about,
    route.menu,
    route.inbox,
    route.agents,
    route.agent,
    route.checks,
    route.check,
    route.approving,
    route.access,
    route.pages,
    route.page,
    route.ticket,
    route.link,
    route.picture
  ].filter(Boolean).length

/** Die Session, die gerade zu lesen ist; verdeckt eine andere Seite sie, keine (remote-control/252). */
export function sessionInSight({ session, form, page, ticket, link }: Route): string | undefined {
  return form || page || ticket || link ? undefined : session?.id
}

/** Ob über den Listen etwas offen ist. */
export const isOpen = (route: Route): boolean => depthOf({ ...route, tab: 'home' }) > 0

/** Ob zwei Stellen dasselbe zeigen; die Zeilen selbst können sich inzwischen geändert haben. */
export function samePlace(one: Route, other: Route): boolean {
  const key = (route: Route): string =>
    JSON.stringify([
      route.tab,
      route.session?.id,
      route.form,
      route.grant?.request.id,
      route.feature,
      route.pull?.id,
      route.map,
      route.about,
      route.menu,
      route.inbox?.id,
      route.agents,
      route.agent,
      route.checks,
      route.check,
      route.approving,
      route.access && [route.access.projectId, route.access.request.holder, route.access.request.since],
      route.pages,
      route.page?.id,
      route.ticket,
      route.link && [route.link.kind, route.link.id],
      route.picture && [route.picture.turn, route.picture.index]
    ])
  return key(one) === key(other)
}
