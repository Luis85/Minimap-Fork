/** Eine Liste je offenem Projekt; beide Detailadressen lesen dieselbe Geräteansicht. */
import * as v from 'valibot'
import { remoteProjects } from '../../shared/remote'
import { remotePullList } from '../../shared/remote/pulls'
import type { RemotePulls } from '../ports/remote-control'
import type { AgentApiGate } from './gate'
import { inspection } from './device-pulls'
import type { createPullBackend } from '../device-sessions/pull-backend'

export function pullClient(
  gate: ReturnType<AgentApiGate['forDevice']> | undefined,
  available: () => boolean,
  backend: Pick<ReturnType<typeof createPullBackend>, 'project' | 'combine'>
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
    if (project) return read('pull-requests.inspect', { project, id }, inspection)
  }
  return {
    available,
    async list() {
      const projects = await read('remote.projects', {}, remoteProjects)
      const lists = await Promise.all(
        (projects ?? []).map(async ({ id: project }) => {
          const value = await read('pull-requests.list', { project }, remotePullList)
          return value ? [{ project, value }] : []
        })
      )
      return backend.combine(lists.flat())
    },
    read: async (id) => (await inspect(id))?.details,
    sessions: async (id) => (await inspect(id))?.sessions
  }
}
