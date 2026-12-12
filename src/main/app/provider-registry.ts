import { efforts, models } from '../../shared/new-session'
import { messages } from '../../shared/i18n/current'
import type { ClaudeStatus } from '../../shared/claude-check'
import type { AgentProvider, AgentSessions } from '../ports/agent-provider'
import type { NativeAgentProvider } from '../ports/native-agent-provider'
import type { ProviderInstance } from '../ports/provider-instance'
import { createProviderRegistry, type ProviderRegistry, type ProviderPolicy } from '../providers'

/** Recovery, Antworten und Abbruch bleiben an das ursprüngliche Modul gebunden.
 * Vor einem neuen Auftrag müssen Register und Richtlinie erneut zustimmen. */
export function registeredChat(registry: ProviderRegistry, id: string, permitted: ProviderPolicy['allows']) {
  const provider = registry.resolve(id, 'existing')?.native
  if (!provider) throw new Error(messages().failures.providerRegistry.chat)
  const allows: ProviderPolicy['allows'] = (root, use, cwd) =>
    use.kind === 'native' &&
    use.instanceId === id &&
    registry.resolve(id)?.native === provider &&
    permitted(root, use, cwd)
  return { provider, allows }
}

/** Die bisherigen Session- und Inbox-Dienste nutzen dasselbe registrierte Modul.
 * Über neue Starts entscheidet zusätzlich die Richtlinie je Umgebung. */
export function backgroundProvider(
  registry: ProviderRegistry,
  id: string
): AgentProvider & { sessions: AgentSessions } {
  const instance = registry.resolve(id, 'existing')
  if (instance?.terminal?.strategy !== 'background' || !instance.authStatus)
    throw new Error(messages().failures.providerRegistry.background)
  return {
    id: instance.instanceId,
    sessions: instance.terminal.jobs,
    authStatus: instance.authStatus,
    ...(instance.turns ? { turns: instance.turns } : {})
  }
}

export function appProviders(
  agent: AgentProvider & { sessions: AgentSessions },
  native: NativeAgentProvider,
  status: () => ClaudeStatus,
  active?: (id: string) => boolean,
  direct?: NonNullable<ProviderInstance['terminal']>
) {
  const providers = createProviderRegistry(active)
  const background = providers.register({
    instanceId: agent.id,
    authStatus: () => agent.authStatus(),
    turns: agent.turns,
    terminal: {
      strategy: 'background',
      jobs: agent.sessions,
      async availability() {
        const { state } = status()
        if (state === 'checking') return { reason: 'checking' }
        if (state === 'failed') return { reason: 'unavailable' }
        return { value: { models: models.map((id) => ({ id, efforts: [...efforts], defaultEffort: null })) } }
      }
    }
  })
  const chat = providers.register({ instanceId: native.id, native, ...(direct ? { terminal: direct } : {}) })
  // Bei den festen Instanzen bedeutet eine Kollision einen Fehler im Zusammenbau.
  if ('reason' in background || 'reason' in chat) throw new Error(messages().failures.providerRegistry.invalid)
  return providers
}
