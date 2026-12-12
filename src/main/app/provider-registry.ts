import { efforts, models } from '../../shared/new-session'
import type { ClaudeStatus } from '../../shared/claude-check'
import type { AgentProvider, AgentSessions } from '../ports/agent-provider'
import type { NativeAgentProvider } from '../ports/native-agent-provider'
import { createProviderRegistry } from '../providers'

export function appProviders(
  agent: AgentProvider & { sessions: AgentSessions },
  native: NativeAgentProvider,
  status: () => ClaudeStatus
) {
  const providers = createProviderRegistry()
  const background = providers.register({
    instanceId: agent.id,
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
  const chat = providers.register({ instanceId: native.id, native })
  // Bei den festen Instanzen bedeutet eine Kollision einen Fehler im Zusammenbau.
  if ('reason' in background || 'reason' in chat)
    throw new Error('Ungültige oder doppelte Anbieterinstanz im Zusammenbau')
  return providers
}
