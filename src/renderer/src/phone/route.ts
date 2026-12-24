import type { RemoteRow } from '../../../shared/remote'

/** Die Reiter am unteren Rand, in ihrer Reihenfolge. */
export const tabs = ['sessions', 'device'] as const
export type Tab = (typeof tabs)[number]

/** Wo das Handy steht: ein Reiter, bei den Sessions auch eine geöffnete. */
export interface Route {
  tab: Tab
  session?: RemoteRow
  /** Das Formular „Neue Session“ steht offen. */
  form?: true
  /** Das Formular setzt `session` in einem neuen Chat fort. */
  from?: Continuation
}

/** Woraus ein neuer Chat entsteht (remote-control/11). */
export interface Continuation {
  /** Die Kennung des Projekts der Session; nur dort geht es weiter. */
  projectId: string
  /** Sie läuft oder wartet: Der neue Chat bekommt einen eigenen Ordner. */
  live: boolean
}
