/** Eine Liste je offenem Projekt; beide Detailadressen lesen dieselbe Geräteansicht. */
import * as v from 'valibot'
import { deviceList } from './device-list'
import type { AgentApiAnswer } from '../../shared/agent-api/mcp-face'
import { remoteProjects, type RemoteProject } from '../../shared/remote'
import { arrangementRefusals, remotePullList, remoteInspection, type RemotePullList } from '../../shared/remote/pulls'
import type { RemotePulls } from '../ports/remote-control'
import type { DeviceConnection } from '../ports/device-gate'
import type { DevicePulls } from '../ports/device-pulls'

type ProjectResult = { project: string; value: RemotePullList } | { name: string; problem: 'unavailable' }

function read<S extends v.GenericSchema>(reply: AgentApiAnswer | undefined, schema: S): v.InferOutput<S> | undefined {
  if (!reply || 'reason' in reply) return
  const parsed = v.safeParse(schema, reply.value)
  if (parsed.success) return parsed.output
}

export function pullClient(
  gate: DeviceConnection | undefined,
  available: () => boolean,
  backend: Pick<DevicePulls, 'project' | 'combine'>
): Pick<RemotePulls, 'available' | 'list' | 'past' | 'read' | 'sessions' | 'arrange'> {
  async function listAt({ id: project, name }: RemoteProject, past?: number): Promise<ProjectResult> {
    const reply = await gate?.call('pull-requests.list', { project, ...(past !== undefined && { past }) })
    if (reply && 'reason' in reply && (reply.reason === 'outside-scope' || reply.reason === 'no-window')) {
      return { name, problem: 'unavailable' }
    }
    return { project, value: deviceList(read(reply, remotePullList)) }
  }
  async function listAll(past?: number): Promise<RemotePullList> {
    const projects = deviceList(read(await gate?.call('remote.projects', {}), remoteProjects))
    const lists = await Promise.all(projects.map((project) => listAt(project, past)))
    // Der Abgleich der Arbeitskopien berücksichtigt nur noch offene Projekte.
    const result = backend.combine(lists.filter((part) => 'value' in part))
    for (const part of lists) if ('problem' in part) result.projects.push(part)
    return result
  }
  async function inspect(id: string) {
    const project = backend.project(id)
    if (project) return read(await gate?.call('pull-requests.inspect', { project, id }), remoteInspection)
  }
  return {
    available,
    list: () => listAll(),
    past: (from) => listAll(from),
    read: async (id) => (await inspect(id))?.details,
    sessions: async (id) => (await inspect(id))?.sessions,
    async arrange(order, authorized) {
      const project = backend.project(order.pull)
      const reply =
        project && (await gate?.call('remote.arrange-pull', { project, ...order }, { deviceCurrent: authorized }))
      if (!reply) return { reason: 'gone' }
      if (!('reason' in reply)) return {}
      return { reason: arrangementRefusals.find((reason) => reason === reply.reason) ?? 'gone' }
    }
  }
}
