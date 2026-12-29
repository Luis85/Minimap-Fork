/** Die Projekte des Rechners zur Wahl und das Öffnen eines geschlossenen (remote-control/83). */
import * as v from 'valibot'
import { remotePaths } from '../../../../shared/remote'
import {
  remoteKnownProjects,
  remoteProjectOpened,
  type RemoteKnownProject,
  type RemoteProjectOpen,
  type RemoteProjectOpened
} from '../../../../shared/remote/projects'
import { patient, settled } from './outcome'
import { read, type Send, type Unread } from './sessions'

/**
 * `right`: Das Gerät darf das nicht (mehr). `uncertain`: Der Rechner sagte nicht, wie es ausging. `unread`: Es ist offen,
 * aber seine Chats ließen sich nicht lesen.
 */
export type ProjectProblem = OpenProblem | 'unread'
type OpenProblem = NonNullable<RemoteProjectOpened['reason']> | 'right' | 'uncertain'

export async function listKnownProjects(send: Send): Promise<RemoteKnownProject[] | Unread> {
  return read(remoteKnownProjects, await patient(() => send(remotePaths.switcher)))
}

/** Nichts, wenn es offen ist. */
export async function openProject(send: Send, project: string): Promise<OpenProblem | undefined> {
  const order: RemoteProjectOpen = { request: crypto.randomUUID(), project }
  const answer = await settled(send, remotePaths.switcher, order)
  if ('reason' in answer) return 'uncertain'
  if (answer.status === 403) return 'right'
  const done = v.safeParse(v.pipe(v.string(), v.parseJson(), remoteProjectOpened), answer.text)
  return answer.status === 200 && done.success ? done.output.reason : 'uncertain'
}
