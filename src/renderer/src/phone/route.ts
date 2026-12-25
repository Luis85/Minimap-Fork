import type { RemoteRow } from '../../../shared/remote'
import type { RemotePull } from '../../../shared/remote/pulls'

/** Die Reiter am unteren Rand, in ihrer Reihenfolge. */
export const tabs = ['chat', 'sessions', 'pulls', 'device'] as const
export type Tab = (typeof tabs)[number]
/** Womit die Seite beginnt. */
export const home = (): Route => ({ tab: 'chat' })

/** Die Reiter eines Pull Requests. */
export const pullTabs = ['overview', 'changes', 'checks', 'discussion'] as const
export type PullTab = (typeof pullTabs)[number]

/** Wo das Handy steht: ein Reiter, bei Sessions und Pull Requests auch das Geöffnete. Eine Session über einem Pull Request führt zurück zu ihm. */
export interface Route {
  tab: Tab
  session?: RemoteRow
  /** Ein neuer Chat steht offen, noch ohne Session. */
  form?: true
  /** Er beginnt als Idee; der Ort bleibt zu ändern. */
  idea?: true
  /** Der neue Chat setzt `session` fort. */
  from?: Continuation
  /** Bei `session` steht der Entwurf der Idee da statt des Gesprächs. */
  draft?: true
  /** Der geöffnete Pull Request. */
  pull?: RemotePull
  /** Sein Reiter; ohne die Übersicht. */
  part?: PullTab
}

/** Woraus ein neuer Chat entsteht: aus einer Session (remote-control/11) oder in einem Pull Request. */
export interface Continuation {
  /** Die Kennung seines Projekts; nur dort geht es weiter. */
  projectId: string
}

/** Der Hauptchat ist der Reiter selbst, nichts darüber Geöffnetes. */
const openedIn = ({ tab, session }: Route) => (tab === 'chat' && session?.main ? undefined : session)

/**
 * Wie viel übereinander offen ist. Der Chat ist der Boden: Ein anderer Reiter liegt über ihm, darauf eine Session und ein
 * neuer Chat. So führt „Zurück“ erst zum Chat, bevor es die Seite verlässt.
 */
export const depthOf = (route: Route): number =>
  [route.tab !== 'chat', route.pull, openedIn(route), route.form].filter(Boolean).length

/** Ob zwei Stellen dasselbe zeigen; die Zeilen selbst können sich inzwischen geändert haben. */
export function samePlace(one: Route, other: Route): boolean {
  const key = (route: Route): string => JSON.stringify([route.tab, openedIn(route)?.id, route.form, route.pull?.id])
  return key(one) === key(other)
}
