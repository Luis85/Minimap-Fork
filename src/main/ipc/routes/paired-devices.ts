/**
 * Die gekoppelten Geräte ändern (agenten-zugriff/59, A23): Der Eintrag `native.remote` des Fensters trägt mehrere Arten,
 * die Geräte darunter gehen je Art als Operation `devices.*` an das Tor, gerufen als der Nutzer an diesem Fenster.
 */
import {
  devicesAcceptCertificate,
  devicesRevoke,
  devicesRevokeAll,
  devicesSetRights
} from '../../../shared/agent-api/operations/manage-paired-devices'
import { operationRequest } from '../../../shared/contract/operation-request'
import type { Devices, RemoteCertificate } from '../../agent-api'
import type { WindowConnection } from '../../ports/connection'
import type { DeviceAdmin } from '../../remote-control'
import { askGate, type AgentOperationParts } from './agent-operations'

/** Der Bestand und das Zertifikat, die auch hinter den Operationen `devices.*` stehen. */
interface TerminalParts {
  devices?: Pick<Devices, 'setRights' | 'revoke' | 'revokeAll'> | undefined
  remoteCertificate?: Pick<RemoteCertificate, 'accept'> | undefined
}

/**
 * Der Mensch am Terminal von `minimap serve --remote` (remote-control/369): derselbe Bestand und dieselben Prüfungen wie
 * am Tor. Er hat kein Fenster, für das er dort eine Operation rufen könnte; ans Terminal kommt nur, wer den Kern startete.
 */
export function terminalDeviceAdmin({ devices, remoteCertificate }: TerminalParts): DeviceAdmin | undefined {
  if (!devices || !remoteCertificate) return undefined
  const answered = <R extends { reason: string }>(result: { ok: true } | R) =>
    'reason' in result ? result : ({ ok: true, value: {} } as const)
  return {
    async setRights({ device, control, start }) {
      const rights = { ...(control !== undefined && { control }), ...(start !== undefined && { start }) }
      return answered(await devices.setRights(device, rights))
    },
    revoke: async (device) => answered(await devices.revoke(device)),
    revokeAll: async () => answered(await devices.revokeAll()),
    acceptCertificate: async (fingerprint) => answered(await remoteCertificate.accept(fingerprint))
  }
}

/** Womit das Fenster `page` Geräte ändert. */
export type DeviceAdminOf = (page: WindowConnection) => DeviceAdmin

export function deviceAdminOf(operations: AgentOperationParts): DeviceAdminOf {
  const setRights = askGate(operations, operationRequest(devicesSetRights))
  const revoke = askGate(operations, operationRequest(devicesRevoke))
  const revokeAll = askGate(operations, operationRequest(devicesRevokeAll))
  const acceptCertificate = askGate(operations, operationRequest(devicesAcceptCertificate))
  return (page) => ({
    setRights: (input) => setRights(input, page),
    revoke: (device) => revoke({ device }, page),
    revokeAll: () => revokeAll({}, page),
    acceptCertificate: (fingerprint) => acceptCertificate({ fingerprint }, page)
  })
}
