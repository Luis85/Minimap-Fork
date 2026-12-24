/**
 * Der Anmeldestand der Provider, die Zustellungen ausführen: je Provider der letzte bekannte, dazu der eine, den die
 * Inbox zeigt. Ein nicht angemeldeter weiterer Provider verdeckt dabei nicht den Stand von Claude Code.
 */
import type { ProviderAuthStatus } from '../../shared/agent-provider'
import type { AgentProfile } from '../../shared/agent-profiles/model'
import type { AgentTurns } from '../ports/agent-provider'
import { readProviderStatus, resolveDeliveryProvider, type DeliveryRuntime } from './delivery-turn'

type Provider = AgentProfile['provider']

export function createProviderStatus(runtime: Pick<DeliveryRuntime, 'provider' | 'providerFor'>, changed: () => void) {
  const known = new Map<Provider, ProviderAuthStatus>()
  let shown: ProviderAuthStatus = 'unknown'

  async function refresh(kind: Provider): Promise<void> {
    const current = await readProviderStatus(resolveDeliveryProvider(runtime, kind))
    known.set(kind, current)
    if (shown === current) return
    if (
      kind === 'claude-code' ||
      !runtime.providerFor ||
      shown === 'unknown' ||
      current === 'signed-in' ||
      !known.has('claude-code')
    ) {
      shown = current
      changed()
    }
  }

  /** Startet Turns nur bei einem angemeldeten Provider. */
  function ready(kind: Provider): AgentTurns | undefined {
    const turns = resolveDeliveryProvider(runtime, kind)?.turns
    return turns && known.get(kind) === 'signed-in' ? turns : undefined
  }
  return { refresh, ready, shown: () => shown }
}
