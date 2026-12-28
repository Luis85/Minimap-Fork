/** Das Startformular der Handyseite setzt das Angebot aus den drei Geräteansichten zusammen. */
import * as v from 'valibot'
import { deviceList } from './device-list'
import { deviceConnections, deviceProjects } from '../../shared/agent-api/operations/remote-projects'
import { remoteOffer, remoteStarted } from '../../shared/remote'
import { notOffered } from '../../shared/remote/offer'
import type { RemoteStarts } from '../ports/remote-control'
import type { DeviceConnection } from '../ports/device-gate'

export function startClient(gate: DeviceConnection | undefined): RemoteStarts {
  async function read<S extends v.GenericSchema>(
    operation: string,
    input: object,
    schema: S
  ): Promise<v.InferOutput<S> | undefined> {
    const reply = await gate?.call(operation, input)
    if (!reply || 'reason' in reply) return
    const result = v.safeParse(schema, reply.value)
    if (result.success) return result.output
  }
  const projects = async () => deviceList(await read('remote.projects', {}, deviceProjects))
  return {
    projects,
    async offer(project) {
      const connections = await read('providers.connection', { project }, deviceConnections)
      if (!connections) return
      const [open, choices] = await Promise.all([
        projects(),
        read('providers.capabilities', { project }, remoteOffer.entries.providers)
      ])
      const { worktree, shared } = open.find((row) => row.id === project) ?? {}
      if (worktree === undefined || !choices) return
      const providers = connections.map(({ id, state }) => {
        if (state !== 'ready') return notOffered(id, state)
        return choices.find((item) => item.id === id) ?? notOffered(id, 'unavailable')
      })
      return { worktree, ...(shared && { shared }), providers }
    },
    async start(input, authorized, onProgress, cancelled) {
      if (!gate) return { reason: 'right' }
      const order = { ...input, kind: 'native' }
      const reply = await gate.call('sessions.start', order, { deviceCurrent: authorized, onProgress, cancelled })
      if ('reason' in reply) {
        switch (reply.reason) {
          case 'outside-scope':
          case 'no-window':
            return { reason: 'closed' }
          case 'invalid-input':
            return { reason: 'changed' }
          case 'session-busy':
          case 'rate-limited':
            return { reason: 'busy' }
          case 'no-caller':
          case 'access-revoked':
          case 'no-access':
            return { reason: 'right' }
          default:
            return { reason: 'failed' }
        }
      }
      const result = v.safeParse(remoteStarted, reply.value)
      return result.success ? result.output : { reason: 'failed' }
    }
  }
}
