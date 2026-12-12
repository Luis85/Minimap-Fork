import { efforts, models } from '../../shared/new-session'
import type { ClaudeStatus } from '../../shared/claude-check'
import type { AgentProvider, AgentSessions } from '../ports/agent-provider'
import type { NativeAgentProvider } from '../ports/native-agent-provider'
import type { ProviderInstance } from '../ports/provider-instance'
import { createProviderRegistry, type ProviderRegistry } from '../providers'

/** Die bisherigen Session- und Inbox-Dienste nutzen dasselbe registrierte Modul.
 * Über neue Starts entscheidet zusätzlich die Richtlinie je Umgebung. */
export function backgroundProvider(
  registry: ProviderRegistry,
  id: string
): AgentProvider & { sessions: AgentSessions } {
  const instance = registry.resolve(id, 'existing')
  if (instance?.terminal?.strategy !== 'background' || !instance.authStatus) throw new Error('Hintergrundinstanz fehlt')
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
  if ('reason' in background || 'reason' in chat)
    throw new Error('Ungültige oder doppelte Anbieterinstanz im Zusammenbau')
  return providers
}
