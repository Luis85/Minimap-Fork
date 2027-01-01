/** Eine Liste je offenem Projekt; beide Detailadressen lesen dieselbe Geräteansicht. */
import * as v from 'valibot'
import { deviceList } from './device-list'
import type { AgentApiAnswer } from '../../shared/agent-api/mcp-face'
import { remoteProjects, type RemoteProject } from '../../shared/remote'
import { arrangementRefusals, remotePullList, remoteInspection, type RemotePullList } from '../../shared/remote/pulls'
import { PULL_CHECK_REFUSALS } from '../../shared/pr-checks'
import { remoteChangePullCheck } from '../../shared/agent-api/operations/remote-change-pull-check'
import { remoteLinkPullTickets } from '../../shared/agent-api/operations/remote-link-pull-tickets'
import { pullTicketsRefusals } from '../../shared/remote/pull-tickets'
import { rankedReply, rankingRefusals } from '../../shared/remote/ranking'
import type { RemotePulls } from '../ports/remote-control'
import type { DeviceConnection } from '../ports/device-gate'
import type { DevicePulls, PullListWish, PullPart } from '../ports/device-pulls'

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
): Pick<
  RemotePulls,
  | 'available'
  | 'list'
  | 'withFeatures'
  | 'past'
  | 'read'
  | 'ticket'
  | 'sessions'
  | 'arrange'
  | 'changeCheck'
  | 'linkTickets'
  | 'rank'
> {
  async function listAt({ id: project, name }: RemoteProject, wish: PullListWish): Promise<ProjectResult> {
    const reply = await gate?.call('pull-requests.list', { project, ...wish })
    if (reply && 'reason' in reply && (reply.reason === 'outside-scope' || reply.reason === 'no-window')) {
      return { name, problem: 'unavailable' }
    }
    return { project, value: deviceList(read(reply, remotePullList)) }
  }
  async function listAll(wish: PullListWish = {}): Promise<RemotePullList> {
    const projects = deviceList(read(await gate?.call('remote.projects', {}), remoteProjects))
    const lists = await Promise.all(projects.map((project) => listAt(project, wish)))
    // Der Abgleich der Arbeitskopien berücksichtigt nur noch offene Projekte.
    const result = backend.combine(lists.filter((part) => 'value' in part))
    for (const part of lists) if ('problem' in part) result.projects.push(part)
    return result
  }
  async function inspect(id: string, part: PullPart) {
    const project = backend.project(id)
    const only = typeof part === 'object' ? part : { part }
    if (project) return read(await gate?.call('pull-requests.inspect', { project, id, ...only }), remoteInspection)
  }
  return {
    available,
    list: () => listAll(),
    withFeatures: () => listAll({ features: true }),
    past: (from) => listAll({ past: from }),
    read: async (id) => (await inspect(id, 'details'))?.details,
    ticket: async (id, ticket) => (await inspect(id, { ticket }))?.ticket,
    sessions: async (id) => (await inspect(id, 'sessions'))?.sessions,
    async arrange(order, authorized) {
      const project = backend.project(order.pull)
      const reply =
        project && (await gate?.call('remote.arrange-pull', { project, ...order }, { deviceCurrent: authorized }))
      if (!reply) return { reason: 'gone' }
      if (!('reason' in reply)) return {}
      return { reason: arrangementRefusals.find((reason) => reason === reply.reason) ?? 'gone' }
    },
    async changeCheck(order, authorized) {
      const project = backend.project(order.pull)
      const reply =
        project && (await gate?.call('remote.change-pull-check', { project, order }, { deviceCurrent: authorized }))
      const done = read(reply || undefined, remoteChangePullCheck.output)
      if (done) return done
      const refused = reply && 'reason' in reply ? reply.reason : 'gone'
      return { reason: PULL_CHECK_REFUSALS.find((reason) => reason === refused) ?? 'failed' }
    },
    async linkTickets(order, authorized) {
      const project = backend.project(order.pull)
      const reply =
        project && (await gate?.call('remote.link-pull-tickets', { project, order }, { deviceCurrent: authorized }))
      const done = read(reply || undefined, remoteLinkPullTickets.output)
      if (done) return done
      if (!reply) return { reason: 'gone' }
      const refused = 'reason' in reply ? reply.reason : undefined
      return { reason: pullTicketsRefusals.find((reason) => reason === refused) ?? 'failed' }
    },
    async rank(order, authorized) {
      const reply = await gate?.call('remote.rank-backlog', order, { deviceCurrent: authorized })
      const done = read(reply, rankedReply)
      if (done) return done
      const refused = reply && 'reason' in reply ? reply.reason : undefined
      return { reason: rankingRefusals.find((reason) => reason === refused) ?? 'gone' }
    }
  }
}
