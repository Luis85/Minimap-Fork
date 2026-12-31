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
    const left = () => results.flatMap((result, index) => (passing(result) ? [index] : []))
    /** Versucht, was noch offen ist; nennt den Grund, wenn weitere Versuche nichts brächten. */
    async function attempt(open: readonly number[]) {
      const asked = open.map((index) => orders[index]!)
      const answer = await service.linkTickets(root, caller, { orders: asked, backlog })
      if ('reason' in answer) return answer.reason === 'busy' ? undefined : answer.reason
      for (const [at, index] of open.entries()) results[index] = answer.value[at]!
      return undefined
    }
    /**
     * Nennt ein Aufruf einen Pull Request mehrmals, kommt je Durchgang einer dran: Solange es vorangeht, geht es gleich
     * weiter, sonst nach einer Pause.
     */
    async function settle() {
      const pauses = [...RETRY_MS]
      for (let open = left(); open.length; open = left()) {
        const refused = await attempt(open)
        if (refused) return refused
        if (left().length < open.length) continue
        const ms = pauses.shift()
        if (ms === undefined) return undefined
        await wait(ms)
      }
      return undefined
    }
    const refused = await settle()
    if (refused) {
      const open = left()
      if (open.length === orders.length)
        return { reason: refused === 'outside-scope' ? 'outside-scope' : 'unavailable' }
      // Was vorher schon gelang, steht: Dann nennt die Antwort je Pull Request, wie es ausging.
      for (const index of open) results[index] = { pull: orders[index]!.pull, reason: 'unavailable' }
    }
    if (results.some((result) => 'changed' in result && result.changed)) changed(root)
    return { value: results }
  }
}

const TOLD: Record<Extract<TicketLinkResult, { reason: string }>['reason'], PullTicketsRefusal> = {
  ...{ missing: 'gone', tickets: 'no-ticket', 'no-record': 'no-record', closed: 'pull-closed' },
  ...{ damaged: 'damaged', copies: 'damaged', stale: 'in-use', busy: 'in-use', unavailable: 'failed' }
}

/** Das eine Ergebnis zu einem Pull Request, mit den Gründen, die Handy und Fenster kennen. */
export const oneTold = (result: TicketLinkResult | undefined): { total: number } | { reason: PullTicketsRefusal } =>
  !result ? { reason: 'failed' } : 'reason' in result ? { reason: TOLD[result.reason] } : { total: result.total }

/** Für das Handy: ein Pull Request je Aufruf. */
export const linkFromDevice =
  (linkTickets: LinkTickets): ImplOf<'pull-request-tickets', 'main'>['link'] =>
  async ({ root, ...order }) => {
    const answer = await linkTickets(root, { kind: 'device' }, [order])
    const told = oneTold('value' in answer ? answer.value[0] : undefined)
    return 'reason' in told ? told : { value: told }
  }
