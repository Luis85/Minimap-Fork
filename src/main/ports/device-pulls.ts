/** Die Kennungen von Projekten und Pull Requests gelten nur in der laufenden Freigabe. */
import type { RemotePullAnswer, RemotePullList, RemotePullSessions } from '../../shared/remote/pulls'

export interface DevicePulls {
  /** Das Tor lässt jede Abfrage nur im geprüften Projekt zu. */
  list(project: string): Promise<RemotePullList>
  inspect(
    project: string,
    id: string,
    signal: AbortSignal
  ): Promise<{ details?: RemotePullAnswer; sessions?: RemotePullSessions } | undefined>
  /** Die Handyseite ordnet Kennungen zu und führt die geprüften Antworten zusammen. */
  project(id: string): string | undefined
  combine(results: readonly { project: string; value: RemotePullList }[]): RemotePullList
}
