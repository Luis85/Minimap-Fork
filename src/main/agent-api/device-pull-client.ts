/** Eine Liste je offenem Projekt; beide Detailadressen lesen dieselbe Geräteansicht. */
import * as v from 'valibot'
import { deviceList } from './device-list'
import { remoteProjects } from '../../shared/remote'
import { remotePullList, remoteInspection } from '../../shared/remote/pulls'
import type { RemotePulls } from '../ports/remote-control'
import type { DeviceConnection } from '../ports/device-gate'
import type { DevicePulls } from '../ports/device-pulls'

export function pullClient(
  gate: DeviceConnection | undefined,
  available: () => boolean,
  backend: Pick<DevicePulls, 'project' | 'combine'>
): RemotePulls {
  async function read<S extends v.GenericSchema>(
    name: string,
    input: object,
    schema: S
  ): Promise<v.InferOutput<S> | undefined> {
    const reply = await gate?.call(name, input)
    if (!reply || 'reason' in reply) return
    const parsed = v.safeParse(schema, reply.value)
    if (parsed.success) return parsed.output
  }
  async function inspect(id: string) {
    const project = backend.project(id)
    if (project) return read('pull-requests.inspect', { project, id }, remoteInspection)
  }
  return {
    available,
    async list() {
      const projects = deviceList(await read('remote.projects', {}, remoteProjects))
      const lists = await Promise.all(
        projects.map(async ({ id: project }) => {
          const value = await read('pull-requests.list', { project }, remotePullList)
          return { project, value: deviceList(value) }
        })
      )
      return backend.combine(lists)
    },
    read: async (id) => (await inspect(id))?.details,
    sessions: async (id) => (await inspect(id))?.sessions
  }
}
