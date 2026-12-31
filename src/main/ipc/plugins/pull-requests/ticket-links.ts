/** Tickets verknüpfen für jeden Aufrufer (remote-control/530): Was gerade besetzt ist, versucht Minimap kurz noch einmal. */
import { setTimeout as delay } from 'node:timers/promises'
import type { AbsolutePath } from '../../../../shared/brands'
import type { ImplOf } from '../../../../shared/capabilities'
import type { PullTicketsRefusal } from '../../../../shared/remote/pull-tickets'
import type { TicketLinkOrder, TicketLinkResult } from '../../../../shared/pull-request-ticket-links'
import type { PathCaller } from '../../../ports/data-folder'
import type { createPullRequests } from '../../../pull-requests'
import { RETRY_MS } from './sessions'

interface Parts {
  service: Pick<ReturnType<typeof createPullRequests>, 'linkTickets'>
  /** Der Ordner des Backlogs in diesem Projekt. */
  backlogOf(root: AbsolutePath): Promise<string>
  /** Nach einer Änderung, damit die Autopiloten den neuen Umfang sehen. */
  changed(root: AbsolutePath): void
  wait?: (ms: number) => Promise<unknown>
}
export type LinkTickets = (
  root: AbsolutePath,
  caller: PathCaller,
  orders: readonly TicketLinkOrder[]
) => Promise<{ value: TicketLinkResult[] } | { reason: 'outside-scope' | 'unavailable' }>

const passing = (result: TicketLinkResult) =>
  'reason' in result && (result.reason === 'stale' || result.reason === 'busy')

export function ticketLinks({ service, backlogOf, changed, wait = delay }: Parts): LinkTickets {
  return async (root, caller, orders) => {
    const results: TicketLinkResult[] = orders.map(({ pull }) => ({ pull, reason: 'busy' }))
    const backlog = await backlogOf(root)
    for (const ms of [0, ...RETRY_MS]) {
      const left = results.flatMap((result, index) => (passing(result) ? [index] : []))
      if (!left.length) break
      if (ms) await wait(ms)
      const orderAt = (index: number) => orders[index]!
      const answer = await service.linkTickets(root, caller, { orders: left.map(orderAt), backlog })
      if ('reason' in answer) {
        if (answer.reason === 'busy') continue
        // Was vorher schon gelang, steht: Dann nennt die Antwort je Pull Request, wie es ausging.
        if (left.length === orders.length)
          return { reason: answer.reason === 'outside-scope' ? 'outside-scope' : 'unavailable' }
        for (const index of left) results[index] = { pull: orderAt(index).pull, reason: 'unavailable' }
        break
      }
      for (const [at, index] of left.entries()) results[index] = answer.value[at]!
    }
    if (results.some((result) => 'changed' in result && result.changed)) changed(root)
    return { value: results }
  }
}

const TOLD: Record<Extract<TicketLinkResult, { reason: string }>['reason'], PullTicketsRefusal> = {
  ...{ missing: 'gone', tickets: 'no-ticket', 'no-record': 'no-record', closed: 'pull-closed' },
  ...{ damaged: 'damaged', copies: 'damaged', stale: 'in-use', busy: 'in-use', unavailable: 'failed' }
}

/** Dasselbe zu einem Pull Request, für das Handy (`device`) und das Fenster (`owner`), mit deren Gründen. */
export const linkOne =
  (linkTickets: LinkTickets, kind: 'device' | 'owner'): ImplOf<'pull-request-tickets', 'main'>['link'] =>
  async ({ root, ...order }) => {
    const answer = await linkTickets(root, { kind }, [order])
    const [result] = 'value' in answer ? answer.value : []
    if (!result) return { reason: 'failed' }
    return 'reason' in result ? { reason: TOLD[result.reason] } : { value: { total: result.total } }
  }
