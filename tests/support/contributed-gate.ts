/**
 * Das Tor für die Operationen einer Kern-Erweiterung, die ein Test über den Schalter der Liste startet (git/14): `operations`
 * geht an `switchMainPlugins`, `agentGate` als Glied an ihren Haupt-Teil. Ohne Register hat jeder die Stufe Sehen.
 */
import { createAgentApiGate, createContributedOperations } from '@src/main/agent-api'
import type { AgentOperationParts } from '@src/main/ipc/routes/agent-operations'
import type { AbsolutePath } from '@src/shared/brands'
import type { AgentOperation } from '@src/shared/agent-api/define-operation'
import { firstOf, readStream } from './stream-reader'

export function contributedGate(contributed: readonly AgentOperation[]) {
  const operations = createContributedOperations(contributed)
  const gate = createAgentApiGate({
    ...{ operations: [], handlers: {} },
    access: {
      check: () => ({ ok: true, level: 'see' }),
      peek: () => ({ ok: true, level: 'see' }),
      onChange: () => ({ dispose: () => {} })
    },
    contributed: operations
  })
  const agentGate: AgentOperationParts['gate'] = gate.forWindow
  const opened = (operation: string, environment: AbsolutePath) => (signal: AbortSignal) =>
    gate.forWindow.subscribe({ operation, caller: { kind: 'owner', environment }, input: {}, signal })
  return {
    ...{ operations, gate, agentGate },
    /** Ein Strom für das Fenster eines Ordners. */
    follow: (operation: string, environment: AbsolutePath) => readStream(opened(operation, environment)),
    /** Nur sein Stand, oder der Grund. */
    async stand(operation: string, environment: AbsolutePath): Promise<unknown> {
      const first = await firstOf(opened(operation, environment))
      return 'snapshot' in first ? first.snapshot : first
    }
  }
}
