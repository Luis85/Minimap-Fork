import type { RemoteRow } from '../../../shared/remote'
import type { RemotePull } from '../../../shared/remote/pulls'

/** Die Reiter am oberen Rand, in ihrer Reihenfolge. */
export const tabs = ['idea', 'sessions', 'pulls', 'device'] as const
export type Tab = (typeof tabs)[number]
/** Womit die Seite beginnt. */
export const home = (): Route => ({ tab: 'idea' })

/** Die Reiter eines Pull Requests. */
export const pullTabs = ['overview', 'changes', 'checks', 'discussion'] as const
export type PullTab = (typeof pullTabs)[number]

/** Wo das Handy steht: ein Reiter, bei Sessions und Pull Requests auch das Geöffnete. Eine Session über einem Pull Request führt zurück zu ihm. */
export interface Route {
  tab: Tab
  session?: RemoteRow
  /** Ein neuer Chat steht offen, noch ohne Session. */
  form?: true
  /** Der neue Chat setzt `session` fort. */
  from?: Continuation
  /** Bei `session` steht der Entwurf der Idee da statt des Gesprächs. */
  draft?: true
  /** Der geöffnete Pull Request. */
  pull?: RemotePull
  /** Sein Reiter; ohne die Übersicht. */
  part?: PullTab
}

/** Woraus ein neuer Chat entsteht (remote-control/11). */
export interface Continuation {
  /** Die Kennung des Projekts der Session; nur dort geht es weiter. */
  projectId: string
}

/** Wie viel übereinander offen ist: die Liste 0, eine Session 1, ein neuer Chat über ihr 2. */
export const depthOf = ({ pull, session, form }: Route): number => [pull, session, form].filter(Boolean).length

/** Ob zwei Stellen dasselbe zeigen; die Zeilen selbst können sich inzwischen geändert haben. */
export function samePlace(one: Route, other: Route): boolean {
  const key = ({ tab, session, form, pull }: Route): string => JSON.stringify([tab, session?.id, form, pull?.id])
  return key(one) === key(other)
}
