/**
 * Alle Sessions, in denen ein Minimap-Agent je dachte (agents-actors-and-personas/71, AGENT-8): Jeder Gedanke hält
 * seine Session über `reserve`, und dabei merkt dieser Teil sie sich in den Daten der App. Die Liste der Sessions und
 * die Startseite zeigen sie darum nie als gewöhnliche, auch nicht, wenn sie beendet, unterbrochen oder vom Journal
 * vergessen ist, keine Umgebung offen ist, die Inbox aus ist oder das Projekt ein eigenes Profil hat.
 *
 * Eine eigene Liste neben `ownSessions` der Laufzeit: Die nennt die Sessions, in denen ihre Chats weitergehen.
 */
import type { PluginContributions } from '../ipc/plugins/contributions'
import type { Disposable } from '../ports/disposable'
import type { Logger } from '../ports/logger'
import type { AutomaticSessionsStore } from '../ports/session-origins'
import type { SessionOwnership } from '../providers'

interface AgentSessionsSources {
  store: AutomaticSessionsStore
  ownership: Pick<SessionOwnership, 'reserve'>
  contributions: Pick<PluginContributions, 'add'>
  log: Pick<Logger, 'error'>
}

/** `ownership` ist die Reservierung für die Laufzeit der Agenten; das Ergebnis nimmt den Beitrag wieder heraus. */
export function rememberedAgentSessions({
  store,
  ownership,
  contributions,
  log
}: AgentSessionsSources): Disposable & Pick<AgentSessionsSources, 'ownership'> {
  const { dispose } = contributions.add('minimap-agent-sessions', { ownSessions: async () => store.ids() })
  return {
    ownership: {
      reserve(session, by, alias) {
        const lease = ownership.reserve(session, by, alias)
        // Vor dem Turn gespeichert. Scheitert das, gilt sie bis zum Neustart, und der nächste Gedanke versucht es erneut.
        const added = lease ? store.add(session) : false
        if (typeof added === 'object') log.error('agents.sessions', added.reason)
        return lease
      }
    },
    dispose
  }
}
