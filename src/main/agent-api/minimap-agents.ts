/** Agenten der Umgebung des Aufrufers. Ein Abonnement hält nur seinen eigenen Hörer (agents-actors-and-personas/78). */
import type { agentsList, agentsChanged, agentsStop } from '../../shared/agent-api/operations/manage-agents'
import type { MinimapAgents } from '../ports/minimap-agents'
import { callerScope } from './caller-scope'
import type { OperationHandler, StreamHandler } from './operation-handler'

export function minimapAgentHandlers(runtime?: () => MinimapAgents | undefined) {
  const list: OperationHandler<typeof agentsList> = {
    scope: callerScope,
    async run({ caller }) {
      return { ok: true, value: (await runtime?.()?.overview(caller.environment)) ?? [] }
    }
  }
  const changed: StreamHandler<typeof agentsChanged> = {
    scope: callerScope,
    async open({ caller }) {
      const agents = runtime?.()
      const read = async () => (await agents?.overview(caller.environment, { recent: true })) ?? []
      let seq = 0
      return {
        async snapshot() {
          // Während des Lesens kann die nächste Änderung eintreffen.
          return { seq, value: await read() }
        },
        subscribe(listener) {
          if (!agents) return { dispose() {} }
          return agents.onChange(() => listener({ seq: ++seq, value: [], prepare: read }))
        }
      }
    }
  }
  const stop: OperationHandler<typeof agentsStop> = {
    scope: callerScope,
    async run({ caller, input }) {
      return runtime?.()?.stop(caller.environment, input)
        ? { ok: true, value: { ok: true } }
        : { reason: 'not-running' }
    }
  }
  return { 'minimap-agents.list': list, 'minimap-agents.changed': changed, 'minimap-agents.stop': stop }
}
