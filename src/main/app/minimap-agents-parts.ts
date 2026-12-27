/**
 * Die Laufzeit der Minimap-Agenten im Zusammenbau (agents-actors-and-personas/71): Nur hier trifft `src/main/agents/`
 * auf Anbieter, Tokens, Inbox und Fenster. Nach außen geht der Port `MinimapAgents` für die Route.
 *
 * - Nachrichten kommen als Ereignis `inbox.message-received` des Katalogs, gelesen werden sie über den Beitrag
 *   `agentChats` der Inbox.
 * - Das Mini-Brain ruft das Tor der Agenten-API ohne Session als `minimap-agent` (agenten-zugriff/22). Ein Zugriff hängt
 *   am Agenten und an der Umgebung; die Sessions seiner Gedanken haben über ihr Token denselben Halter.
 * - Ein Gedanke läuft als Turn im Standardkonto des Ordners, mit einem Token für genau diesen Agenten.
 * - Geöffnete Umgebungen, laufende Gedanken und die Sessions der Chats stehen im Behälter der Beiträge, wie die einer
 *   Erweiterung: Beenden fragt nach ihnen, und die Liste der Sessions zeigt sie nicht.
 */
import { createHmac, randomBytes, randomUUID } from 'node:crypto'
import { catalogList } from '../../shared/agent-api/operations/find-out-what-minimap-can-do'
import { profileAgentId } from '../../shared/agent-api/caller-tokens'
import type { AgentId } from '../../shared/agent-api/caller'
import { shippedAgent } from '../../shared/agents/shipped'
import type { SessionServerCommand } from '../../shared/agent-api/session-server'
import * as v from 'valibot'
import { absolutePathSchema, type AbsolutePath, type SessionId } from '../../shared/brands'
import type { BrainStop } from '../../shared/contract/minimap-agents'
import { messages } from '../../shared/i18n/current'
import { minimapAgentCaller, type AgentApiGate } from '../agent-api'
import { createAgentRuntime, type AgentOperations } from '../agents'
import type { PluginContributions } from '../ipc/plugins/contributions'
import type { SessionVariables } from '../mcp-endpoint'
import type { LocalEvents } from '../page/local-events'
import { createStateSource } from '../page/state-source'
import type { AgentProvider } from '../ports/agent-provider'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Logger } from '../ports/logger'
import type { McpTokenFile } from '../ports/mcp-endpoint'
import type { MinimapAgents } from '../ports/minimap-agents'
import type { UnattendedAccount } from '../ports/unattended-account'
import { withCode, type WriteFailure } from '../ports/write-failure'
import type { Prompts } from '../prompts'
import { accountTurns, type ProviderPolicy, type SessionOwnership } from '../providers'

import type { Activations } from './agent-activation-parts'

interface MinimapAgentsSources {
  activations?: Activations | undefined
  files: EnvironmentFiles
  log: Pick<Logger, 'error'>
  /** Das Geheimnis dieses Rechners für die Namen der Journale (`src/main/agents/journal.ts`). */
  key: McpTokenFile
  prompts: Pick<Prompts, 'filled'>
  contributions: Pick<PluginContributions, 'add' | 'agentChats'>
  events: Pick<LocalEvents, 'every'>
  /** Der Server `minimap` für die Session eines Gedankens, solange `mcpServerMinimap` an ist. */
  server(): SessionServerCommand | undefined
  /** Das Token je Session, gebunden an den genannten Agenten; ohne offene Umgebung keins. */
  tokenOfAgent(agentId: AgentId, agentRevision?: string): SessionVariables
  accounts: Pick<UnattendedAccount, 'of' | 'hold'>
  /** Wartet auf die Prüfung von Git beim Start der App; bis dahin gibt die Freigabe nichts frei. */
  gitChecked(): Promise<void>
  /** Meldet, dass sich ein Konto oder seine Anmeldung geändert hat, und dass Git jetzt ein anderes ist. */
  loginChanged: readonly ((listener: () => void) => Disposable)[]
  agentOf(id: string): Pick<AgentProvider, 'turns' | 'authStatus'> | undefined
  policy: Pick<ProviderPolicy, 'turns' | 'turnStop' | 'accountStop'>
  ownership: Pick<SessionOwnership, 'reserve'>
  /** Das Tor der Agenten-API für das Mini-Brain, unabhängig vom Schalter `mcpServerMinimap`: Der gilt dem Server. */
  gate: Pick<AgentApiGate, 'answer'>
}

/**
 * Eine Nachricht des Menschen in der Inbox. Als Name und Form statt über den Katalog: Das Ereignis gehört der
 * Erweiterung `inbox`, und der Kern übersetzt auch ohne sie.
 */
const HUMAN_MESSAGE = 'inbox.message-received'
const humanMessage = v.object({ environment: absolutePathSchema, from: v.literal('human') })

/** Das Mini-Brain am Tor: Aufrufer ist der Agent selbst, ohne Session und ohne Token. Das Tor prüft den Zugriff. */
function operationsAt(gate: MinimapAgentsSources['gate']): AgentOperations {
  return {
    async read(id, environment, operation, agentRevision) {
      const agent = v.safeParse(profileAgentId, id)
      if (!agent.success) return { reason: 'no-caller' }
      const caller = minimapAgentCaller(agent.output, environment, agentRevision)
      const list = await gate.answer({ operation: catalogList.id, caller, input: {} })
      if ('reason' in list) return list
      const catalog = v.safeParse(catalogList.output, list.value)
      if (!catalog.success) return { reason: 'operation-failed' }
      const entry = catalog.output.operations.find((candidate) => candidate.id === operation)
      if (entry?.kind !== 'call' || entry.effect !== 'read' || entry.humanOnly) return { reason: 'no-access' }
      const answer = await gate.answer({ operation, caller, input: {} })
      return 'reason' in answer ? answer : { text: answer.text ?? JSON.stringify(answer.value) }
    }
  }
}

/** Das Geheimnis, wie `journalNames` es anlegt; anderer Inhalt ist beschädigt und wäre vielleicht zu erraten. */
const journalSecretSchema = v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/))

/**
 * Der Name eines Journals: ohne das Geheimnis nicht zu erraten, darum nie aus einem geklonten Ordner. An ihm hängen alle
 * Journale dieses Rechners; angelegt wird es darum nur, wenn es fehlt. Ist es nicht lesbar oder beschädigt, gibt es
 * keinen Namen, und der Agent ruht. Der Grund steht einmal im Protokoll, und die nächste Frage liest neu.
 */
export function journalNames(
  key: McpTokenFile,
  log: Pick<Logger, 'error'>
): (root: AbsolutePath, agentId: string, origin?: 'shipped' | 'project') => Promise<string | undefined> {
  type Loaded = { value: string } | { reason: 'unreadable' | 'malformed' } | WriteFailure
  let secret: Promise<Loaded> | undefined
  let told: string | undefined
  async function load(): Promise<Loaded> {
    const known = await key.read()
    if (typeof known === 'object') return known
    if (known !== undefined) return v.is(journalSecretSchema, known) ? { value: known } : { reason: 'malformed' }
    const value = randomBytes(32).toString('hex')
    const written = await key.write(value)
    return 'ok' in written ? { value } : written
  }
  return async (root, agentId, origin) => {
    const loaded = await (secret ??= load())
    if ('reason' in loaded) {
      secret = undefined
      const cause = withCode(loaded.reason, loaded)
      if (told !== cause) log.error('agents.journal-key', cause)
      told = cause
      return undefined
    }
    return createHmac('sha256', loaded.value)
      .update(`${origin === 'project' ? 'project\0' : ''}${agentId}\0${root}`)
      .digest('hex')
      .slice(0, 32)
  }
}

export function composeMinimapAgents(sources: MinimapAgentsSources): MinimapAgents & Disposable {
  const { accounts, agentOf, policy, contributions } = sources

  /** Angemeldet und in dieser Umgebung erlaubt, sonst der Grund. Eine nicht lesbare Anmeldung prüft der Turn selbst. */
  async function connected(environment: AbsolutePath): Promise<true | { reason: BrainStop }> {
    const account = accounts.of(environment)
    if (!account) return { reason: 'account-missing' }
    await sources.gitChecked()
    const stop = policy.turnStop(environment, account)
    if (stop) return { reason: stop }
    const agent = agentOf(account)
    if (!agent) return { reason: 'account-missing' }
    const status = agent.turns ? await agent.authStatus() : 'unavailable'
    return status === 'signed-out' || status === 'unavailable' ? { reason: status } : true
  }

  const changes = createStateSource<[]>()
  const runtime = createAgentRuntime({
    chats: () => contributions.agentChats(),
    files: sources.files,
    journalName: journalNames(sources.key, sources.log),
    operations: operationsAt(sources.gate),
    thoughts: {
      connected,
      turns: accountTurns(accounts, agentOf, policy, 'thought'),
      reserve(session: SessionId) {
        const lease = sources.ownership.reserve(session, 'minimap-agent')
        return lease && { dispose: () => lease.release(true) }
      },
      access({ cwd, sessionId, agentId, agentRevision }) {
        const server = sources.server()
        const agent = v.safeParse(profileAgentId, agentId)
        if (!server || !agent.success) return undefined
        const issued = sources.tokenOfAgent(agent.output, agentRevision)({ cwd, sessionId })
        return issued && { server, variables: issued.variables, end: () => issued.end() }
      },
      promptText: (id) => sources.prompts.filled(id)
    },
    definitions: async (root) => [shippedAgent, ...((await sources.activations?.definitions(root)) ?? [])],
    activation: (root, id) => sources.activations?.activation(root, id),
    ...(sources.activations && {
      validate: sources.activations.validate,
      activationStatus: sources.activations.activationStatus
    }),
    changed: () => changes.emit(),
    now: Date.now,
    uuid: () => randomUUID(),
    log: sources.log
  })

  const held: Disposable[] = [
    ...(sources.activations
      ? [
          sources.activations.onChange((root) => {
            changes.emit()
            runtime.messageReceived(root)
          })
        ]
      : []),
    ...sources.loginChanged.map((follow) => follow(() => runtime.brainChanged())),
    contributions.add('minimap-agents', {
      running: () => runtime.running(),
      closing: (count) => messages().agentMessages.shipped.closing(count),
      ownSessions: async () => runtime.ownSessions(),
      // Nur mit Fenster: Sie antworten sonst unbeaufsichtigt auf offene Nachrichten.
      windowOpened: (root) => runtime.environmentOpened(root)
    }),
    {
      dispose: sources.events.every(({ name, payload }) => {
        const message = name === HUMAN_MESSAGE ? v.safeParse(humanMessage, payload) : undefined
        if (message?.success) runtime.messageReceived(message.output.environment)
      })
    }
  ]
  return {
    async overview(root, options) {
      const rows = await runtime.overview(root, options)
      return sources.activations && contributions.agentChats() ? sources.activations.withRevocable(root, rows) : rows
    },
    stop: (environment, thought) => runtime.stop(environment, thought),
    onChange: (listener) => changes.on(listener),
    dispose() {
      for (const one of held) one.dispose()
      runtime.dispose()
    }
  }
}
