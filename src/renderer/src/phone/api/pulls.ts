/**
 * Pull Requests lesen, abgleichen, ordnen und dem Autopiloten übergeben. Sonst ändert das Handy daran nichts, außer dass der Rechner eine
 * dort gestartete Session mit dem Pull Request verknüpft (`starts.ts`).
 */
import * as v from 'valibot'
import type { HandoverRefusal } from '../../../../shared/pull-request-handover'
import type { PullCheckRefusal } from '../../../../shared/pr-checks'
import { remotePullCheckDone, type RemotePullCheckOrder } from '../../../../shared/remote/pull-checks'
import {
  remotePullTicketsDone,
  type PullTicketsRefusal,
  type RemotePullTicketsOrder,
  pullTicketPath
} from '../../../../shared/remote/pull-tickets'
import { remoteItems, remotePaths } from '../../../../shared/remote'
import { remoteRanked, type RankingRefusal, type RemoteRanking } from '../../../../shared/remote/ranking'
import {
  remoteArranged,
  remoteHanded,
  remotePullAnswer,
  remotePullList,
  remotePullSessions,
  remotePullTicketAnswer,
  remoteWaiting,
  type ArrangementRefusal,
  type RemoteArrangement,
  type RemoteHandover,
  type RemotePullAnswer,
  type RemotePullList,
  type RemotePullSessions,
  type RemotePullTicketAnswer,
  type RemoteWaiting
} from '../../../../shared/remote/pulls'
import { read, type Send, type Unread } from './sessions'
import { patient } from './outcome'

/** `features`: dazu Epics und Features. */
export async function listPulls(send: Send, features: boolean): Promise<RemotePullList | Unread> {
  const path = features ? remotePaths.pullFeatures : remotePaths.pulls
  return read(remotePullList, await patient(() => send(path)))
}

/** Eine Seite der erledigten je Projekt, ab der Stelle `from`. */
export async function listPastPulls(send: Send, from: number): Promise<RemotePullList | Unread> {
  return read(remotePullList, await patient(() => send(remoteItems.pastPulls + from)))
}

/** Welche auf eine Antwort warten; dafür liest der Rechner kaum etwas von GitHub. */
export async function listWaiting(send: Send): Promise<RemoteWaiting | Unread> {
  return read(remoteWaiting, await patient(() => send(remotePaths.waiting)))
}

/** Lässt den Rechner jetzt mit Git und GitHub abgleichen und wartet darauf; wie es ausging, nennt die nächste Liste. */
export async function syncPulls(send: Send): Promise<void> {
  await patient(() => send(remotePaths.sync, {}))
}

/** `left`: Wer die Ansicht verlässt, wartet nicht weiter. */
export async function readPull(send: Send, id: string, left: AbortSignal): Promise<RemotePullAnswer | Unread> {
  return read(remotePullAnswer, await patient(() => send(remoteItems.pull + id, undefined, left)))
}

/** Derselbe Pull Request, ohne auf die Plattform zu warten (remote-control/214). */
export async function readPullAtOnce(send: Send, id: string, left: AbortSignal): Promise<RemotePullAnswer | Unread> {
  return read(remotePullAnswer, await patient(() => send(remoteItems.pullAtOnce + id, undefined, left)))
}

/** Eines seiner Tickets zum Lesen; `path`: im Projekt. */
export async function readPullTicket(
  send: Send,
  id: string,
  path: string,
  left: AbortSignal
): Promise<RemotePullTicketAnswer | Unread> {
  return read(remotePullTicketAnswer, await patient(() => send(pullTicketPath(id, path), undefined, left)))
}

/** Welche Sessions der Liste zu ihm gehören und ob dort eine beginnen kann. */
export async function readPullSessions(
  send: Send,
  id: string,
  left: AbortSignal
): Promise<RemotePullSessions | Unread> {
  return read(remotePullSessions, await patient(() => send(remoteItems.pullSessions + id, undefined, left)))
}

/** Übergeben oder zurücknehmen; doppelt schadet nicht. Ohne Rückgabe steht es auf GitHub. */
export async function handOver(send: Send, order: RemoteHandover): Promise<HandoverRefusal | undefined> {
  const answer = await patient(() => send(remotePaths.handover, order))
  const status = 'status' in answer ? answer.status : undefined
  // Das Recht fehlt inzwischen: Geschehen ist nichts.
  if (status === 403) return 'missing'
  const done = 'text' in answer && v.safeParse(v.pipe(v.string(), v.parseJson(), remoteHanded), answer.text)
  return status === 200 && done && done.success ? done.output.reason : 'uncertain'
}

/** `forbidden`: Dem Gerät fehlt das Recht. `uncertain`: Ob es gespeichert ist, zeigt erst die nächste Liste. */
export type NotArranged = ArrangementRefusal | 'forbidden' | 'uncertain'

export type NotRanked = RankingRefusal | 'forbidden' | 'uncertain'

/** Ordnet ein Epic oder Feature am Rechner; gespeichert nennt er den Stand danach. */
export async function rankBacklog(
  send: Send,
  order: RemoteRanking
): Promise<{ revision: string } | { reason: NotRanked }> {
  const answer = await send(remotePaths.rank, order)
  if ('status' in answer && answer.status === 403) return { reason: 'forbidden' }
  const done = await read(remoteRanked, answer)
  if (!('reason' in done)) return done
  return { reason: done.reason === 'offline' ? 'uncertain' : done.reason }
}

/** Setzt ihn am Rechner an eine andere Stelle; ohne Rückgabe ist es gespeichert. */
export async function arrangePull(send: Send, order: RemoteArrangement): Promise<NotArranged | undefined> {
  const answer = await send(remotePaths.arrange, order)
  if ('status' in answer && answer.status === 403) return 'forbidden'
  const done = await read(remoteArranged, answer)
  return done.reason === 'offline' ? 'uncertain' : done.reason
}

export type NotChanged = PullCheckRefusal | 'forbidden' | 'uncertain'
/** Ändert einen eigenen Check eines Pull Requests; `pushed`: Der Commit ist auch beim Git-Server. */
export async function changePullCheck(
  send: Send,
  order: RemotePullCheckOrder
): Promise<{ pushed: boolean } | { reason: NotChanged }> {
  const answer = await send(remotePaths.pullChecks, order)
  if ('status' in answer && answer.status === 403) return { reason: 'forbidden' }
  const done = await read(remotePullCheckDone, answer)
  if (!('reason' in done)) return done
  return { reason: done.reason === 'offline' ? 'uncertain' : done.reason }
}

export type NotLinked = PullTicketsRefusal | 'forbidden' | 'uncertain'
/** Verknüpft Tickets mit einem Pull Request oder löst sie; `total`: So viele sind es danach. Doppelt schadet nicht. */
export async function linkPullTickets(
  send: Send,
  order: RemotePullTicketsOrder
): Promise<{ total: number } | { reason: NotLinked }> {
  const answer = await patient(() => send(remotePaths.pullTickets, order))
  if ('status' in answer && answer.status === 403) return { reason: 'forbidden' }
  const done = await read(remotePullTicketsDone, answer)
  if (!('reason' in done)) return done
  return { reason: done.reason === 'offline' ? 'uncertain' : done.reason }
}
