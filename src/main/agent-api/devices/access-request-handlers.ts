/** Die Bitte eines Agenten um Zugriff am gekoppelten Gerät (checks/14): dieselbe Anfrage wie auf der Karte im Fenster. */
import type { remoteAccessRequests, remoteDecideAccess } from '../../../shared/agent-api/operations/remote-checks'
import { sameHolder } from '../../../shared/agent-api/caller'
import type { AccessHandlerParts } from '../access/handlers'
import { callerScope, type OperationHandler } from '../gate'
import { stillAllowed } from './still-allowed'

/** Lang genug für ein Gespräch über einen Check; am Rechner gibt es auch andere Fristen. */
const DURATION = '1h'

export function accessRequestDeviceHandlers({ granting }: Pick<AccessHandlerParts, 'granting'>) {
  const list: OperationHandler<typeof remoteAccessRequests> = {
    device: true,
    scope: callerScope,
    async run({ scope: { environment } }) {
      if (!granting) return { reason: 'failed' }
      return { ok: true, value: { requests: granting.list(environment).requests } }
    }
  }
  const decide: OperationHandler<typeof remoteDecideAccess> = {
    device: true,
    scope: callerScope,
    async run(call) {
      if (!granting) return { reason: 'failed' }
      const { environment } = call.scope
      const { holder, since, decision } = call.input
      // Eine neuere Bitte, vielleicht um mehr, hat der Mensch nicht gesehen.
      const open = granting
        .list(environment)
        .requests.find((one) => sameHolder(one.holder, holder) && one.since === since)
      if (!open) return { reason: 'gone' }
      if (!stillAllowed(call)) return { reason: 'access-revoked' }
      if (decision === 'decline') granting.decline(holder, environment, 'phone')
      else {
        const granted = granting.grant(environment, { holder, level: open.level, duration: DURATION }, 'phone')
        if ('reason' in granted) return { reason: granted.reason === 'no-request' ? 'gone' : 'failed' }
      }
      return { ok: true, value: {} }
    }
  }
  return { 'remote.access-requests': list, 'remote.decide-access': decide } as const
}
