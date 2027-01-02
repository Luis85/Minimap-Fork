/** Die Roadmap des gewählten Projekts lesen. Beim Verlassen der Ansicht bricht die Anfrage ab. */
import { remoteItems } from '../../../../shared/remote'
import { remoteRoadmap, type RemoteRoadmap } from '../../../../shared/remote/roadmap'
import { patient } from './outcome'
import { read, type Send, type Unread } from './sessions'

export type { Roadmap } from '../../../../shared/remote/roadmap'

export async function fetchRoadmap(send: Send, project: string, left: AbortSignal): Promise<RemoteRoadmap | Unread> {
  return read(remoteRoadmap, await patient(() => send(remoteItems.roadmap + project, undefined, left)))
}
