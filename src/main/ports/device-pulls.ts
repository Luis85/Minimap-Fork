/** Die Kennungen von Projekten und Pull Requests gelten nur in der laufenden Freigabe. */
import type {
  RemoteArranged,
  RemoteArrangement,
  RemotePullAnswer,
  RemotePullList,
  RemotePullSessions,
  RemotePullTicketAnswer
} from '../../shared/remote/pulls'
import type { RemoteRanked, RemoteRanking } from '../../shared/remote/ranking'

/** Was von der Liste verlangt ist. `past`: die erledigten ab dieser Stelle statt der offenen. `features`: dazu Epics und Features. */
export interface PullListWish {
  past?: number
  features?: true
}

/** Nur ein Teil eines Pull Requests oder eines seiner Tickets: Seine Sessions kennt der Rechner, die Einzelheiten warten auf GitHub (remote-control/373). */
export type PullPart = 'details' | 'sessions' | { ticket: string }

export interface DevicePulls {
  /** Das Tor lässt jede Abfrage nur im geprüften Projekt zu. */
  list(project: string, wish?: PullListWish): Promise<RemotePullList>
  inspect(
    project: string,
    id: string,
    signal: AbortSignal,
    part?: PullPart
  ): Promise<{ details?: RemotePullAnswer; sessions?: RemotePullSessions; ticket?: RemotePullTicketAnswer } | undefined>
  arrange(project: string, order: RemoteArrangement, authorized: () => boolean): Promise<RemoteArranged>
  /** Seine Kennung auf dem Rechner, wenn er zu diesem offenen Projekt gehört. */
  recordOf(project: string, id: string): Promise<string | undefined>
  /** Seine Akte änderte sich eben: Die nächste Antwort liest sie neu, ohne die Plattform zu fragen. */
  renew(): void
  rank(order: RemoteRanking, authorized: () => boolean): Promise<RemoteRanked>
  /** Die Handyseite ordnet Kennungen zu und führt die geprüften Antworten zusammen. */
  project(id: string): string | undefined
  combine(results: readonly { project: string; value: RemotePullList }[]): RemotePullList
}
