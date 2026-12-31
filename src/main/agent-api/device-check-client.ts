/** Checks und Bitten um Zugriff für ein gekoppeltes Gerät (checks/14): je offenem Projekt eine Frage am Tor, das jedes Recht prüft. */
import * as v from 'valibot'
import {
  remoteAccessRequests,
  remoteCheckContentOperation,
  remoteCheckDocumentOperation,
  remoteChecks
} from '../../shared/agent-api/operations/remote-checks'
import { DOCUMENT_REFUSALS, GROUP_REFUSALS } from '../../shared/pr-checks'
import { remoteProjects } from '../../shared/remote'
import type { RemoteCheckRefusal } from '../../shared/remote/checks'
import type { DeviceConnection } from '../ports/device-gate'
import type { RemoteChecks } from '../ports/remote-control'

const REFUSALS: Readonly<Record<string, RemoteCheckRefusal>> = {
  gone: 'gone',
  'outside-scope': 'gone',
  'no-window': 'gone',
  changed: 'changed',
  denied: 'denied',
  incomplete: 'incomplete',
  'no-access': 'right',
  'access-revoked': 'right',
  'no-caller': 'right'
}
const refusal = (reason: string | undefined): RemoteCheckRefusal => REFUSALS[reason ?? ''] ?? 'failed'

export function checkClient(gate: DeviceConnection | undefined): RemoteChecks {
  async function read<S extends v.GenericSchema>(operation: string, input: object, schema: S) {
    const answer = await gate?.call(operation, input)
    if (!answer || 'reason' in answer) return undefined
    const parsed = v.safeParse(schema, answer.value)
    return parsed.success ? parsed.output : undefined
  }
  async function send(operation: string, input: object, authorized: () => boolean) {
    const answer = await gate?.call(operation, input, { deviceCurrent: authorized })
    return answer && !('reason' in answer) ? ({ value: true } as const) : { reason: refusal(answer?.reason) }
  }
  const projects = async () => (await read('remote.projects', {}, remoteProjects)) ?? []
  return {
    list: async () =>
      Promise.all(
        (await projects()).map(async ({ id: project, name }) => {
          const overview = await read(remoteChecks.id, { project }, remoteChecks.output)
          return { id: project, name, ...(overview && { overview }) }
        })
      ),
    async access() {
      const found = (await projects()).map(async ({ id: projectId, name: project }) => {
        const asked = await read(remoteAccessRequests.id, { project: projectId }, remoteAccessRequests.output)
        return (asked?.requests ?? []).map((request) => ({ projectId, project, request }))
      })
      return (await Promise.all(found)).flat()
    },
    async ofPull(project, pull) {
      const answer = await gate?.call(remoteChecks.id, { project, pull })
      if (answer && 'reason' in answer && refusal(answer.reason) === 'gone') return { reason: 'gone' }
      const overview = v.safeParse(remoteChecks.output, answer && 'value' in answer ? answer.value : undefined)
      return overview.success ? { overview: overview.output } : { reason: 'failed' }
    },
    async content(project, name, pull) {
      const answer = await gate?.call(remoteCheckContentOperation.id, { project, name, ...(pull && { pull }) })
      if (!answer) return { reason: 'failed' }
      if ('reason' in answer) {
        if (answer.reason === 'granted') return { reason: 'granted' }
        return { reason: refusal(answer.reason) === 'gone' ? 'gone' : 'failed' }
      }
      const content = v.safeParse(remoteCheckContentOperation.output, answer.value)
      return content.success ? { content: content.output } : { reason: 'failed' }
    },
    async document({ project, name, commit, pull }) {
      const input = { project, name, commit, ...(pull !== undefined && { pull }) }
      const answer = await gate?.call(remoteCheckDocumentOperation.id, input)
      if (!answer) return { reason: 'failed' }
      if ('reason' in answer) return { reason: DOCUMENT_REFUSALS.find((one) => one === answer.reason) ?? 'failed' }
      const document = v.safeParse(remoteCheckDocumentOperation.output, answer.value)
      return document.success ? { document: document.output } : { reason: 'failed' }
    },
    order: (order, authorized) => send('remote.order-check', order, authorized),
    async saveGroup(order, authorized) {
      const answer = await gate?.call('remote.save-check-group', order, { deviceCurrent: authorized })
      if (answer && !('reason' in answer)) return { value: true }
      const reason = answer?.reason
      if (refusal(reason) === 'right') return { reason: 'right' }
      return { reason: GROUP_REFUSALS.find((one) => one === reason) ?? 'failed' }
    },
    decideAccess: (decision, authorized) => send('remote.decide-access', decision, authorized)
  }
}
