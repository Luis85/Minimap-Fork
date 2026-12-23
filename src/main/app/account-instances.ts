/**
 * Die Instanzen der weiteren Konten (mehrere-konten/04, ADR 0037): Jedes eingetragene Konto steht mit Chat, Turns und
 * Sessions im Register der Anbieter und verschwindet beim Entfernen, ohne Neustart. Ein Konto behält seine Bausteine,
 * auch wenn es umbenannt wird; Kennung und Ordner ändern sich nie. Ob es starten darf, entscheidet die Zugangsprüfung.
 */
import { messages } from '../../shared/i18n/current'
import type { ClaudeStatus } from '../../shared/claude-check'
import type { AccountPlace } from '../ports/agent-cli'
import type { AccountQuota } from '../ports/account-quota'
import type { NativeAgentProvider } from '../ports/native-agent-provider'
import type { AgentSessions } from '../ports/agent-provider'
import type { Disposable } from '../ports/disposable'
import type { ProviderRegistry } from '../providers'
import type { AccountAgent } from './app-parts'
import { backgroundInstance } from './background-instance'

export interface AccountInstances extends Disposable {
  /** Meldet neue Konten an und entfernte ab. */
  sync(accounts: readonly AccountPlace[]): void
  /** Die Bausteine eines weiteren Kontos; `undefined`: nicht eingetragen. */
  agentOf(id: string): AccountAgent | undefined
  /** Die Sessions jedes weiteren Kontos, jede Liste für sich: Wer alles Laufende wissen muss, sieht so auch Ausfälle. */
  sessions(): AgentSessions[]
}

export function createAccountInstances(
  providers: Pick<ProviderRegistry, 'register' | 'unregister' | 'quota'>,
  status: () => ClaudeStatus,
  agentFor?: (account: AccountPlace) => AccountAgent,
  chatFor?: (account: AccountPlace) => NativeAgentProvider & Disposable,
  quotaFor?: (id: string) => AccountQuota
): AccountInstances {
  const live = new Map<string, { agent: AccountAgent; chat: (NativeAgentProvider & Disposable) | undefined }>()

  function add(account: AccountPlace): void {
    if (!agentFor) return
    const agent = agentFor(account)
    const chat = chatFor?.(account)
    if ('reason' in providers.register(backgroundInstance(agent, status, chat)))
      throw new Error(messages().failures.providerRegistry.invalid)
    if (quotaFor) providers.quota.add(quotaFor(account.id))
    live.set(account.id, { agent, chat })
  }
  function drop(id: string): void {
    providers.unregister(id)
    providers.quota.remove(id)
    live.get(id)?.chat?.dispose()
    live.delete(id)
  }

  return {
    sync(accounts) {
      for (const id of [...live.keys()]) if (!accounts.some((account) => account.id === id)) drop(id)
      for (const account of accounts) if (!live.has(account.id)) add(account)
    },
    agentOf: (id) => live.get(id)?.agent,
    sessions: () => Array.from(live.values(), ({ agent }) => agent.sessions),
    dispose() {
      for (const { chat } of live.values()) chat?.dispose()
      live.clear()
    }
  }
}
