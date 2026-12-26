/**
 * Gekoppelte Geräte verwalten (agenten-zugriff/59): `devices.set-rights`, `devices.revoke` und `devices.revoke-all`. Alle
 * drei löst nur der Mensch am Fenster aus; jeden anderen Aufrufer, auch ein Gerät selbst, weist das Tor vorher mit
 * `human-only` ab. Sie gelten dem Profil: Ein Gerät ist an keinen Ordner gebunden (E148).
 */
import type {
  devicesRevoke,
  devicesRevokeAll,
  devicesSetRights
} from '../../../shared/agent-api/operations/manage-paired-devices'
import { callerScope, type OperationHandler } from '../gate'
import type { Devices } from '../paired-devices'

export interface DeviceHandlerParts {
  /** Das Register der Geräte; ohne Journal der Erteilungen gibt es keines, und kein Gerät ist gekoppelt. */
  devices?: Pick<Devices, 'setRights' | 'revoke' | 'revokeAll'> | undefined
}

const done = { ok: true, value: {} } as const
const notFound = { reason: 'not-found' } as const

export function deviceHandlers({ devices }: DeviceHandlerParts) {
  const setRights: OperationHandler<typeof devicesSetRights> = {
    scope: callerScope,
    async run({ input: { device, control, start } }) {
      const rights = { ...(control !== undefined && { control }), ...(start !== undefined && { start }) }
      const set = (await devices?.setRights(device, rights)) ?? notFound
      return 'reason' in set ? set : done
    }
  }
  const revoke: OperationHandler<typeof devicesRevoke> = {
    scope: callerScope,
    async run({ input: { device } }) {
      const revoked = (await devices?.revoke(device)) ?? notFound
      return 'reason' in revoked ? revoked : done
    }
  }
  const revokeAll: OperationHandler<typeof devicesRevokeAll> = {
    scope: callerScope,
    async run() {
      const revoked = await devices?.revokeAll()
      return revoked && 'reason' in revoked ? revoked : done
    }
  }
  return { 'devices.set-rights': setRights, 'devices.revoke': revoke, 'devices.revoke-all': revokeAll } as const
}
