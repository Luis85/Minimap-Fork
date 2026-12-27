/** Welche Dienste die Agentenlaufzeit braucht und welche Operationen sie am Tor lesen darf. */
import type { AgentDefinition } from '../../shared/agents/model'
import type { AbsolutePath } from '../../shared/brands'
import type { AgentOverview } from '../../shared/contract/minimap-agents'
import type { AgentChats } from '../ports/agent-chats'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Logger } from '../ports/logger'
import type { openAgentJournal } from './journal'
import type { AgentThoughts } from './thought'

/**
 * Die schmale Naht zum Tor der Agenten-API: Das Mini-Brain liest nur darüber, nie über einen Handler. Der Zusammenbau
 * ruft das Tor dafür als `minimap-agent` ohne Session (agenten-zugriff/22).
 */
export interface AgentOperations {
  read(
    agentId: string,
    environment: AbsolutePath,
    operation: string,
    agentRevision?: string
  ): Promise<{ text: string } | { reason: string }>
}

export interface AgentRuntimeParts {
  /** Die Chats der Inbox; abgeschaltet keine. */
  chats(): AgentChats | undefined
  files: Parameters<typeof openAgentJournal>[0] & Pick<EnvironmentFiles, 'hash' | 'list'>
  /** Der Name des Journals auf diesem Rechner, für niemanden sonst zu erraten; ohne ihn ruht der Agent. */
  journalName(root: AbsolutePath, agentId: string, origin: AgentDefinition['origin']): Promise<string | undefined>
  operations: AgentOperations
  thoughts: AgentThoughts
  /** Agenten mit eigener Instanz. Die Projektdateien zeigt die Übersicht auch ohne Aktivierung. */
  definitions(root: AbsolutePath): readonly AgentDefinition[] | Promise<readonly AgentDefinition[]>
  /** Der aktuelle Inhalt des Projekts deckt noch genau diese Definition. */
  validate?(root: AbsolutePath, agent: AgentDefinition): Promise<boolean>
  activationStatus?(
    root: AbsolutePath,
    id: string,
    definition?: AgentDefinition
  ): NonNullable<AgentOverview['activation']>
  /** Der auf diesem Rechner aktivierte Stand eines Agenten aus Projektdateien (`revisionOf`), oder keiner. */
  activation(root: AbsolutePath, agentId: string): string | undefined
  /** Der Stand eines Agenten hat sich geändert; der Zusammenbau meldet es den Fenstern. */
  changed(): void
  now(): number
  uuid(): string
  log: Pick<Logger, 'error'>
}
