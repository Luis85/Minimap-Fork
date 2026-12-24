import type { RemoteRow } from '../../../shared/remote'
import type { RemotePull } from '../../../shared/remote-pulls'

/** Die Reiter am unteren Rand, in ihrer Reihenfolge. */
export const tabs = ['sessions', 'pulls', 'device'] as const
export type Tab = (typeof tabs)[number]

/** Wo das Handy steht: ein Reiter, bei Sessions und Pull Requests auch das Geöffnete. */
export interface Route {
  tab: Tab
  session?: RemoteRow
  /** Das Formular „Neue Session“ steht offen. */
  form?: true
  /** Das Formular setzt `session` in einem neuen Chat fort. */
  from?: Continuation
  /** Der geöffnete Pull Request. */
  pull?: RemotePull
}

/** Woraus ein neuer Chat entsteht (remote-control/11). */
export interface Continuation {
  /** Die Kennung des Projekts der Session; nur dort geht es weiter. */
  projectId: string
  /** Sie läuft oder wartet: Der neue Chat bekommt einen eigenen Ordner. */
  live: boolean
}
