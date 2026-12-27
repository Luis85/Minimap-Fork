/**
 * Gekoppelte Geräte verwalten (agenten-zugriff/59): `devices.set-rights`, `devices.revoke` und `devices.revoke-all`, dazu
 * `devices.accept-certificate` für das Zertifikat ihres Servers (agenten-zugriff/63).
 * `devices.activity` liest die letzten Zeitpunkte (agenten-zugriff/62). Nur der Mensch am Fenster erreicht sie.
 * Sie gelten dem Profil. Ein Gerät ist an keinen Ordner gebunden (E148).
 */
import type { DeviceJournal } from '../../ports/device-journal'
import type {
  devicesActivity,
  devicesAcceptCertificate,
  devicesRevoke,
  devicesRevokeAll,
  devicesSetRights
} from '../../../shared/agent-api/operations/manage-paired-devices'
import { callerScope, type OperationHandler } from '../gate'
import type { Devices } from '../paired-devices'
import type { RemoteCertificate } from '../remote-certificate'

export interface DeviceHandlerParts {
  /** Nur die Zeitpunkte aus dem Geräteprotokoll des Profils. */
  deviceJournal?: Pick<DeviceJournal, 'read'> | undefined
  /** Das Register der Geräte; ohne Journal der Erteilungen gibt es keines, und kein Gerät ist gekoppelt. */
  devices?: Pick<Devices, 'setRights' | 'revoke' | 'revokeAll'> | undefined
  /** Das bekannte Zertifikat von Remote Control; ohne es wartet keines auf eine Bestätigung. */
  remoteCertificate?: Pick<RemoteCertificate, 'accept'> | undefined
}

const done = { ok: true, value: {} } as const
const notFound = { reason: 'not-found' } as const

export function deviceHandlers({ devices, remoteCertificate, deviceJournal }: DeviceHandlerParts) {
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
  const acceptCertificate: OperationHandler<typeof devicesAcceptCertificate> = {
    scope: callerScope,
    async run({ input: { fingerprint } }) {
      const accepted = (await remoteCertificate?.accept(fingerprint)) ?? notFound
      return 'reason' in accepted ? accepted : done
    }
  }
  const activity: OperationHandler<typeof devicesActivity> = {
    scope: callerScope,
    async run({ input: { id } }) {
      if (!deviceJournal) return { reason: 'not-loaded' }
      const value = await deviceJournal.read(id)
      if (value.unavailable) return { reason: 'write-failed' }
      return { ok: true, value }
    }
  }
  return {
    'devices.activity': activity,
    'devices.set-rights': setRights,
    'devices.revoke': revoke,
    'devices.revoke-all': revokeAll,
    'devices.accept-certificate': acceptCertificate
  } as const
}
