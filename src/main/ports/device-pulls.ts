/** Die Kennungen von Projekten und Pull Requests gelten nur in der laufenden Freigabe. */
import type {
  RemoteArranged,
  RemoteArrangement,
  RemotePullAnswer,
  RemotePullList,
  RemotePullSessions
} from '../../shared/remote/pulls'

/** Was von der Liste verlangt ist. `past`: die erledigten ab dieser Stelle statt der offenen. `features`: dazu Epics und Features. */
export interface PullListWish {
  past?: number
  features?: true
}

export interface DevicePulls {
  /** Das Tor lässt jede Abfrage nur im geprüften Projekt zu. */
  list(project: string, wish?: PullListWish): Promise<RemotePullList>
  inspect(
    project: string,
    id: string,
    signal: AbortSignal
  ): Promise<{ details?: RemotePullAnswer; sessions?: RemotePullSessions } | undefined>
  arrange(project: string, order: RemoteArrangement, authorized: () => boolean): Promise<RemoteArranged>
  /** Die Handyseite ordnet Kennungen zu und führt die geprüften Antworten zusammen. */
  project(id: string): string | undefined
  combine(results: readonly { project: string; value: RemotePullList }[]): RemotePullList
}
