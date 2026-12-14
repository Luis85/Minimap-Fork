/**
 * Registry der verfügbaren AgentProvider im Hauptprozess (gemini-integration/02).
 * Hält keinen Modulzustand: Jede App-Instanz erzeugt ihre eigene Registry über `createAgentProviderRegistry`.
 */
import { DEFAULT_PROVIDER_ID, type AgentProviderId } from '../../shared/agent-provider'
import type { AgentProvider } from '../ports/agent-provider'

export interface AgentProviderRegistry {
  get(id: string): AgentProvider | undefined
  list(): readonly AgentProvider[]
  ids(): readonly string[]
  defaultProvider(): AgentProvider
  resolve(id?: AgentProviderId): AgentProvider | undefined
}

export function createAgentProviderRegistry(
  providers: readonly AgentProvider[],
  defaultId: AgentProviderId = DEFAULT_PROVIDER_ID
): AgentProviderRegistry {
  const byId = new Map<string, AgentProvider>()
  for (const provider of providers) {
    if (!byId.has(provider.id)) byId.set(provider.id, provider)
  }
  const ordered = [...byId.values()]
  if (!ordered.length) throw new Error('Mindestens ein AgentProvider ist erforderlich.')

  const defaultProvider = (): AgentProvider => byId.get(defaultId) ?? ordered[0]!

  return {
    get: (id) => byId.get(id),
    list: () => [...ordered],
    ids: () => ordered.map((provider) => provider.id),
    defaultProvider,
    resolve: (id) => (id === undefined ? defaultProvider() : byId.get(id))
  }
}
