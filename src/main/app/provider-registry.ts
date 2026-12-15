import { pathPlatformFor } from '../../shared/path-containment'
import { efforts, models } from '../../shared/new-session'
import { messages } from '../../shared/i18n/current'
import type { ClaudeStatus } from '../../shared/claude-check'
import type { AgentProvider, AgentSessions } from '../ports/agent-provider'
import type { NativeAgentProvider } from '../ports/native-agent-provider'
import type { ProviderInstance } from '../ports/provider-instance'
import type { AppParts } from './app-parts'
import type { AppFiles } from '../host'
import type { AppData } from '../ports/app-data'
import type { createLifecycle } from './lifecycle'
import type { ProviderTarget } from '../../shared/sessions/provider-offer'
import {
  createProviderPolicy,
  createProviderPreferences,
  createProviderRegistry,
  type ProviderRegistry,
  type ProviderPolicy
} from '../providers'

/** Recovery, Antworten und Abbruch bleiben an das ursprüngliche Modul gebunden.
 * Vor einem neuen Auftrag müssen Register und Richtlinie erneut zustimmen. */
export function registeredChat(registry: ProviderRegistry, id: string, permitted: ProviderPolicy['allows']) {
  const provider = registry.resolve(id, 'existing')?.native
  if (!provider) throw new Error(messages().failures.providerRegistry.chat)
  const modules = new Map<string, NativeAgentProvider>()
  for (const target of registry.targets('all')) {
    if (target.kind !== 'native') continue
    const native = registry.resolve(target.instanceId, 'existing')?.native
    if (native) modules.set(target.instanceId, native)
  }
  const allows: ProviderPolicy['allows'] = (root, use, cwd) => {
    if (use.kind === 'terminal')
      return !!use.handoff && !!registry.resolve(use.instanceId)?.terminal && permitted(root, use, cwd)
    const bound = modules.get(use.instanceId)
    return (
      use.kind === 'native' &&
      !!bound &&
      registry.resolve(use.instanceId)?.native === bound &&
      permitted(root, use, cwd)
    )
  }
  const others = [...modules.values()].filter((item) => item !== provider)
  return { provider, others, allows }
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
  direct?: NonNullable<ProviderInstance['terminal']>,
  backgroundChat?: NativeAgentProvider
) {
  if (backgroundChat && backgroundChat.id !== agent.id) throw new Error(messages().failures.providerRegistry.invalid)
  const providers = createProviderRegistry(active)
  const background = providers.register({
    instanceId: agent.id,
    ...(backgroundChat && { native: backgroundChat }),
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

export function composeProviders(
  parts: Pick<AppParts, 'native' | 'resolveCodex' | 'directTerminal' | 'platform'>,
  background: AgentProvider & { sessions: AgentSessions },
  appData: AppData,
  appFiles: AppFiles,
  own: ReturnType<typeof createLifecycle>['own'],
  fallback: () => ProviderTarget,
  status: () => ClaudeStatus
) {
  const preferences = createProviderPreferences(appData, fallback, () => providers.targets('all'), parts.resolveCodex)
  const owners = parts.native.owners?.(appFiles)
  const nativeProvider = own(parts.native.codex(appFiles, owners))
  const providers: ProviderRegistry = appProviders(
    background,
    nativeProvider,
    status,
    preferences.active,
    parts.directTerminal?.(preferences.codexTerminal),
    parts.native.claude && own(parts.native.claude(owners))
  )
  const agentProvider = backgroundProvider(providers, background.id)
  const { platform } = parts
  void platform.gitSupport?.check()
  const policy = createProviderPolicy(
    appData,
    pathPlatformFor(platform.id),
    agentProvider.id,
    preferences.enabled,
    platform.gitSupport?.ready
  )
  return { preferences, providers, agentProvider, nativeProvider, policy, previousWriter: owners?.occupied }
}
