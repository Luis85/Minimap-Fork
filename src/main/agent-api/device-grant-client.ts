/** Bitten um eine Freigabe für ein gekoppeltes Gerät (checks/11): je offenem Projekt eine Frage am Tor, das jedes Recht prüft. */
import * as v from 'valibot'
import { remoteGrants } from '../../shared/agent-api/operations/ask-for-a-grant'
import { remoteProjects } from '../../shared/remote'
import type { RemoteGrantRefusal } from '../../shared/remote/grants'
import type { DeviceConnection } from '../ports/device-gate'
import type { RemoteGrants } from '../ports/remote-control'

const REFUSALS: Readonly<Record<string, RemoteGrantRefusal>> = {
  'not-found': 'gone',
  'outside-scope': 'gone',
  'no-window': 'gone',
  changed: 'changed',
  incomplete: 'incomplete',
  'no-access': 'right',
  'access-revoked': 'right',
  'no-caller': 'right'
}

export function grantClient(gate: DeviceConnection | undefined): RemoteGrants {
  async function read<S extends v.GenericSchema>(operation: string, input: object, schema: S) {
    const answer = await gate?.call(operation, input)
    if (!answer || 'reason' in answer) return undefined
    const parsed = v.safeParse(schema, answer.value)
    return parsed.success ? parsed.output : undefined
  }
  return {
    async list() {
      const projects = (await read('remote.projects', {}, remoteProjects)) ?? []
      const lists = await Promise.all(
        projects.map(async ({ id: project, name }) => {
          const found = await read(remoteGrants.id, { project }, remoteGrants.output)
          return (found?.requests ?? []).map((request) => ({ projectId: project, project: name, request }))
        })
      )
      return lists.flat().toSorted((a, b) => a.request.askedAt - b.request.askedAt)
    },
    async decide(decision, authorized) {
      const answer = await gate?.call('remote.decide-grant', decision, { deviceCurrent: authorized })
      if (!answer) return { reason: 'failed' }
      return 'reason' in answer ? { reason: REFUSALS[answer.reason] ?? 'failed' } : { value: true }
    }
  }
}
