/** Tickets vom Handy aus mit einem Pull Request verknüpfen und lösen (remote-control/530). Rein. */
import * as v from 'valibot'
import { remoteItems } from '.'

/** So viele auf einmal; das Handy schickt meist eines. */
const MOST = 100
const paths = v.pipe(v.array(v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(1024))), v.maxLength(MOST))

/** `pull`: seine Kennung in der Liste des Handys. Tickets heißen mit ihrem Pfad im Projekt. */
export const remotePullTicketsOrder = v.pipe(
  v.strictObject({ pull: v.pipe(v.string(), v.uuid()), link: paths, unlink: paths }),
  v.check(({ link, unlink }) => link.length + unlink.length > 0)
)
export type RemotePullTicketsOrder = v.InferOutput<typeof remotePullTicketsOrder>

/**
 * Warum nichts geändert ist. `no-ticket`: Eines der Tickets gibt es nicht. `no-record`: Der Pull Request hat auf dem
 * Rechner keine Akte. `damaged`: Sie lässt sich nicht lesen oder liegt in verschiedenen Fassungen da. `in-use`: Jemand
 * anderes schreibt gerade.
 */
export const pullTicketsRefusals = [
  ...(['gone', 'no-ticket', 'no-record', 'pull-closed'] as const),
  ...(['damaged', 'in-use', 'failed'] as const)
] as const
export type PullTicketsRefusal = (typeof pullTicketsRefusals)[number]

/** `total`: So viele Tickets sind danach verknüpft. */
export const remotePullTicketsDone = v.union([
  v.object({ total: v.number() }),
  v.object({ reason: v.picklist(pullTicketsRefusals) })
])
export type RemotePullTicketsDone = v.InferOutput<typeof remotePullTicketsDone>

/** Das Ticket mit diesem Pfad am Pull Request `id`. */
export const pullTicketPath = (id: string, path: string): string =>
  `${remoteItems.pullTicket}${id}/${encodeURIComponent(path)}`
