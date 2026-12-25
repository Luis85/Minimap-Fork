/**
 * Das Fenster als Aufrufer der Agenten-API (agenten-zugriff/43, E84, E86): Ein Eintrag des Vertrags, der auf eine
 * Operation des Katalogs zeigt (`operationRequest`), geht durch dasselbe Tor und zum selben Handler wie CLI und MCP.
 *
 * Nur hier entsteht ein `owner`, aus der Verbindung des Fensters und seiner Umgebung im Register der Fenster, nie aus
 * einer Eingabe (`tests/lint/besitzer-nur-aus-dem-fenster.test.ts`). Das ganze Fenster ist der Nutzer, samt dem Code der
 * Erweiterungen in ihm: Der Hauptprozess kann beide nicht unterscheiden. Darum läuft Code aus einem Ordner erst nach dem
 * Vertrauen (`src/main/ipc/plugins/user-extensions.ts`).
 */
import * as v from 'valibot'
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import type { Owner } from '../../../shared/agent-api/caller'
import type { OperationAnswer, OperationRequestEntry } from '../../../shared/contract/operation-request'
import type { AgentApiGate } from '../../agent-api'
import type { ConnectionScope, ScopeOf } from '../../page/connection-scope'
import type { WindowConnection } from '../../ports/connection'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'

export interface AgentOperationParts {
  /** Das Tor für ein Fenster; der Schalter `mcpServerMinimap` gilt ihm nicht, er gilt Tür und Server. */
  gate: AgentApiGate['forWindow']
  registry: Pick<WindowRegistry, 'environmentOf'>
  scopeOf: ScopeOf
}

const noEnvironment = { reason: 'no-environment' } as const
const failed = { reason: 'operation-failed' } as const

/** Der Aufrufer hinter einem Fenster; die Startseite hat keine Umgebung. */
function windowCaller({ registry }: AgentOperationParts, sender: WindowConnection): Owner | typeof noEnvironment {
  const environment = registry.environmentOf(sender)?.path
  return environment ? { kind: 'owner', environment } : noEnvironment
}

/** Bricht ab, sobald das Fenster schließt, neu lädt oder abstürzt; `dispose` meldet vorher ab. */
function whileOpen(scope: ConnectionScope): { signal: AbortSignal } & Disposable {
  const gone = new AbortController()
  const ending: Disposable = { dispose: () => gone.abort() }
  scope.own(ending)
  return { signal: gone.signal, dispose: () => scope.disown(ending) }
}

/** Die Route eines Eintrags aus `operationRequest`: ruft seine Operation als `owner` am Tor. */
export function askGate<Op extends AgentCall>(parts: AgentOperationParts, entry: OperationRequestEntry<Op>) {
  return async (input: v.InferOutput<Op['input']>, sender: WindowConnection): Promise<OperationAnswer<Op>> => {
    const caller = windowCaller(parts, sender)
    if ('reason' in caller) return caller
    const open = whileOpen(parts.scopeOf(sender))
    try {
      const answer = await parts.gate.answer({ operation: entry.operation, caller, input, signal: open.signal })
      const read = v.safeParse(entry.output, answer)
      return read.success ? read.output : failed
    } finally {
      open.dispose()
    }
  }
}
