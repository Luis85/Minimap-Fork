/** Tickets am gekoppelten Gerät verknüpfen (remote-control/530): Was dahinter liegt, weiß die Fähigkeit `pull-request-tickets`. */
import type { ImplOf } from '../../../shared/capabilities'
import type { remoteLinkPullTickets } from '../../../shared/agent-api/operations/remote-link-pull-tickets'
import { callerScope, type OperationHandler } from '../gate'
import { stillAllowed } from './still-allowed'

export interface PullTicketsParts {
  /** Wer Tickets mit Pull Requests verknüpft; bei jeder Frage neu, denn die Erweiterung lässt sich abschalten. */
  pullTickets?: (() => ImplOf<'pull-request-tickets', 'main'> | undefined) | undefined
}

export function pullTicketsHandler({ pullTickets }: PullTicketsParts) {
  const link: OperationHandler<typeof remoteLinkPullTickets> = {
    device: true,
    scope: callerScope,
    async run(call) {
      const { input, device, scope } = call
      const { pull: shown, ...tickets } = input.order
      const pull = await device?.targets.pulls?.recordOf(input.project, shown)
      if (pull === undefined) return { reason: 'gone' }
      const provider = pullTickets?.()
      if (!provider) return { reason: 'failed' }
      // Zwischen Annahme und Auftrag kann der Rechner das Recht entziehen.
      if (!stillAllowed(call)) return { reason: 'access-revoked' }
      const done = await provider.link({ root: scope.environment, pull, ...tickets })
      device?.targets.pulls?.renew()
      if ('value' in done) return { ok: true, value: done.value }
      return { reason: done.reason === 'unavailable' ? 'failed' : done.reason }
    }
  }
  return { 'remote.link-pull-tickets': link }
}
