/** Der Server erhält ausschließlich den Zugang zum Tor und die Teile der Kopplung. */
import type * as v from 'valibot'
import type { DeviceNotice } from '../../shared/agent-api/devices'
import type { CertificateChange } from '../../shared/agent-api/remote-certificate'
import type {
  devicesAcceptCertificate,
  devicesRevoke,
  devicesRevokeAll,
  devicesSetRights
} from '../../shared/agent-api/operations/manage-paired-devices'
import type { OperationAnswer } from '../../shared/contract/operation-request'
import type { RemoteDevice, RemoteUnsaved } from '../../shared/remote'
import type { CertificateTrust, PairedDevices, RemoteControl, RemoteChat } from '../ports/remote-control'
import type { Disposable } from '../ports/disposable'
import type { Logger } from '../ports/logger'

/** Die gekoppelten Geräte des Kerns (`src/main/agent-api/paired-devices.ts`): für den Server und zum Auflisten. */
export interface RemoteDeviceStock extends PairedDevices {
  list(): RemoteDevice[]
  notices(): readonly DeviceNotice[]
  unsaved(): RemoteUnsaved['reason'] | undefined
  save(): Promise<void> | undefined
  /** Der Abgleich mit dem Journal der Erteilungen. */
  check(): Promise<void>
}

/** Das bekannte Zertifikat des Kerns (`src/main/agent-api/remote-certificate.ts`): für den Server und das Fenster. */
export interface RemoteCertificateStock extends CertificateTrust {
  waiting(): CertificateChange | undefined
}

/** Womit ein Fenster Geräte ändert: die Operationen `devices.*` am Tor, gerufen als der Nutzer an ihm. */
export interface DeviceAdmin {
  setRights(input: v.InferInput<(typeof devicesSetRights)['input']>): Promise<OperationAnswer<typeof devicesSetRights>>
  revoke(device: string): Promise<OperationAnswer<typeof devicesRevoke>>
  revokeAll(): Promise<OperationAnswer<typeof devicesRevokeAll>>
  acceptCertificate(fingerprint: string): Promise<OperationAnswer<typeof devicesAcceptCertificate>>
}

interface ShareGate {
  connect(current: () => boolean, stopped: AbortSignal): RemoteChat
  keepWatching(): Disposable
}
export interface RemoteSources {
  host?: RemoteControl | undefined
  devices?: RemoteDeviceStock | undefined
  certificate?: RemoteCertificateStock | undefined
  log: Pick<Logger, 'info' | 'warn' | 'error'>
  gate: ShareGate
}
