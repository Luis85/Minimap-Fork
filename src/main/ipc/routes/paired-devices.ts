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
import type { WindowConnection } from '../../ports/connection'
import type { DeviceAdmin } from '../../remote-control'
import { askGate, type AgentOperationParts } from './agent-operations'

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
