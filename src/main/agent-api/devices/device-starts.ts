/** Geräteansichten des Angebots und des nativen Starts (agenten-zugriff/61). */
import * as v from 'valibot'
import { sessionsStart } from '../../../shared/agent-api/operations/manage-sessions'
import { providersCapabilities, providersConnection } from '../../../shared/agent-api/operations/native-preflight'
import { deviceConnections } from '../../../shared/agent-api/operations/remote-projects'
import { remoteOffer, remoteStart, remoteStarted } from '../../../shared/remote'
import { callerScope, type OperationHandlers } from '../gate'

const project = v.strictObject({ project: remoteStart.entries.project })

export const deviceStartOperations = [
  { ...providersConnection, input: project, output: deviceConnections },
  { ...providersCapabilities, input: project, output: remoteOffer.entries.providers },
  {
    ...sessionsStart,
    input: v.strictObject({ ...remoteStart.entries, kind: v.literal('native') }),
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
      return value ? { ok: true, value } : { reason: 'no-window' }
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
      const authorized = () => !signal.aborted && !device.recheck() && (device.current?.() ?? true)
      if (!authorized()) return { reason: 'access-revoked' }
      // Auch eine Ablehnung kann den Namen eines bereits angelegten Branches enthalten.
      const value = await device.targets.starts.start(order, authorized)
      return { ok: true, value }
    }
  }
}
