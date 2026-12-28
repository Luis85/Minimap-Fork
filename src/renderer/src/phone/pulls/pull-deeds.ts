/** Was sich mit einem Pull Request aus der Liste heraus tun lässt (remote-control/320); ohne seine Einzelheiten zu laden. */
import type { RemoteRow } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote/pulls'

export interface PullDeeds {
  /** `open`: Es gibt einen Chat dazu. `begin`: Es kann einer beginnen. */
  chat?: 'open' | 'begin' | undefined
  hand?: 'give' | 'take-back' | undefined
}

/** Der Chat zu diesem Pull Request, in dem man weiterschreibt; was dich braucht, zuerst, wie in der Liste. */
export const chatOf = (rows: readonly RemoteRow[] | undefined): RemoteRow | undefined =>
  rows?.find(({ kind, closed }) => kind === 'native' && !closed)

/** Die Sessions, die der Rechner diesem Pull Request zuordnet. */
export const sessionsOf = (rows: readonly RemoteRow[] | undefined, id: string): RemoteRow[] =>
  rows?.filter(({ pull }) => pull?.id === id) ?? []

export function pullDeeds(
  { id, handover, chat, ready }: RemotePull,
  rows: readonly RemoteRow[] | undefined,
  /** Ob dieses Gerät Sessions starten und den Autopiloten beauftragen darf. */
  may: boolean
): PullDeeds {
  // Solange der Autopilot ihn hat, beginnt hier kein Chat.
  const begins = may && !handover ? 'begin' : undefined
  const hand = handover === 'queued' ? 'take-back' : ready && !chat ? 'give' : undefined
  return { chat: chatOf(sessionsOf(rows, id)) ? 'open' : begins, hand: may ? hand : undefined }
}
