/** Geräteansichten des Angebots und des nativen Starts (agenten-zugriff/61). */
import { deviceInputs } from '../../../shared/agent-api/device-inputs'
import { sessionsStart } from '../../../shared/agent-api/operations/manage-sessions'
import { providersCapabilities, providersConnection } from '../../../shared/agent-api/operations/native-preflight'
import { deviceConnections } from '../../../shared/agent-api/operations/remote-projects'
import { remoteOffer, remoteStarted } from '../../../shared/remote'
import { asking, withoutRequest } from '../../../shared/remote/device-rights'
import { callerScope, type OperationHandlers } from '../gate'

export const deviceStartOperations = [
  { ...providersConnection, input: deviceInputs['providers.connection'], output: deviceConnections },
  { ...providersCapabilities, input: deviceInputs['providers.capabilities'], output: remoteOffer.entries.providers },
  {
    ...sessionsStart,
    input: deviceInputs['sessions.start'],
    output: remoteStarted
  }
] as const

const scope: typeof callerScope = (request) => callerScope(request)
const atDevice = { device: true, scope } as const

export const deviceStartHandlers: OperationHandlers<typeof deviceStartOperations> = {
  'providers.connection': {
    ...atDevice,
    async run({ device, input }) {
      const value = await device?.targets.starts?.connection(input.project)
      return value ? { ok: true, value } : { reason: 'no-window' }
    }
  },
  'providers.capabilities': {
    ...atDevice,
    async run({ device, input }) {
      const value = await device?.targets.starts?.capabilities(input.project)
      if (!device || !value) return { reason: 'no-window' }
      return { ok: true, value: device.caller.control ? value : asking(value) }
    }
  },
  'sessions.start': {
    ...atDevice,
    async run({ device, input, signal }) {
      if (!device?.targets.starts) return { reason: 'operation-failed' }
      const { kind: _kind, ...order } = input
      const { source } = order
      if (source && device.targets.allowed && !(await device.targets.allowed('session', source.session))) {
        return { ok: true, value: { reason: 'no-history' } }
      }
      // „Alles erlauben“ erteilt jede Freigabe im Voraus: Dafür braucht das Gerät beide Rechte (remote-control/138, E329).
      const permits = () => order.profile !== 'allow-all' || device.controls()
      const authorized = () => !signal.aborted && !device.recheck() && permits() && (device.current?.() ?? true)
      if (!permits()) return { ok: true, value: { reason: 'right' } }
      if (!authorized()) return { reason: 'access-revoked' }
      // Auch eine Ablehnung kann den Namen eines bereits angelegten Branches enthalten.
      const { onProgress, cancelled, caller } = device
      const value = await device.targets.starts.start(order, authorized, onProgress, cancelled, caller.id)
      if ('reason' in value || device.caller.control) return { ok: true, value }
      return { ok: true, value: { ...value, row: withoutRequest(value.row) } }
    }
  }
}
