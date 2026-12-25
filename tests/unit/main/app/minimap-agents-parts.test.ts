/**
 * Die Agenten im Zusammenbau: der echte Turn von Claude Code über einer simulierten CLI, die echten Tokens je Session
 * und die Ereignisse des Katalogs. Der Gedanke bekommt den Server `minimap` und ein Token für genau diesen Agenten.
 */
import { describe, expect, it, vi } from 'vitest'
import { claudeTurns } from '@src/main/adapters/claude-provider/turns'
import { createSessionTokens, sessionVariables } from '@src/main/agent-api'
import { composeMinimapAgents, journalNames } from '@src/main/app/minimap-agents-parts'
import { createPluginContributions } from '@src/main/ipc/plugins/contributions'
import type { ClaudeProcess } from '@src/main/ports/claude-cli'
import type { AgentChatReply } from '@src/main/ports/agent-chats'
import { localEvents } from '@src/main/page/local-events'
import { createSessionOwnership } from '@src/main/providers'
import type { AccountHold } from '@src/main/ports/unattended-account'
import { SHIPPED_AGENT_ID } from '@src/shared/agent-profiles/shipped-agent'
import { absolutePath, eventIdOf } from '@src/shared/brands'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { cliCallsOver } from '@tests/fakes/cli-calls'
import { memoryFiles } from '@tests/fakes/memory-files'
import { memoryTokenFile } from '@tests/fakes/mcp-endpoint'

const root = absolutePath('/projects/demo')
const message = '0b6f3d2e-8a41-4c5d-9e7f-1a2b3c4d5e6f'

function setup({ server = true, allowed = true } = {}) {
  const tokens = createSessionTokens()
  const seen: { args: readonly string[]; stdin: string; agent: unknown }[] = []
  const run: NonNullable<ClaudeProcess['printClaude']> = async (args, options, stdout) => {
    const write = (value: object) => stdout(JSON.stringify(value) + '\n')
    if (args.includes('auth')) {
      write({ loggedIn: true, authMethod: 'claude.ai', apiProvider: 'firstParty' })
      return { exitCode: 0, stderr: '' }
    }
    const session_id = args[args.indexOf('--session-id') + 1]!
    const token = options.env?.['MINIMAP_AGENT_TOKEN']
    seen.push({ args, stdin: options.stdin, agent: token && tokens.recognize(token) })
    write({ type: 'system', subtype: 'init', session_id })
    write({ type: 'result', is_error: false, session_id, structured_output: { kind: 'reply', body: 'Das Board.' } })
    return { exitCode: 0, stderr: '' }
  }
  const turns = claudeTurns(cliCallsOver(run), { available: async () => true, permissions: async () => ({}) })
  const contributions = createPluginContributions({ error: vi.fn() })
  const replies: AgentChatReply[] = []
  const open = [{ chat: 'c1', id: message, text: 'Was sehe ich?' }]
  contributions.add('inbox', {
    agentChats: {
      rootOf: async () => root,
      open: async () => open,
      async reply(_root, _agentId, reply) {
        replies.push(reply)
        return { ok: true }
      }
    }
  })
  const events = localEvents(vi.fn())
  const agents = composeMinimapAgents({
    files: memoryFiles({}),
    log: { error: vi.fn() },
    key: memoryTokenFile(),
    prompts: { filled: catalogueTexts('de') },
    contributions,
    events,
    server: () => (server ? { command: '/opt/minimap', args: ['--minimap-mcp-server=minimap'] } : undefined),
    tokenOfAgent: (agentId) => sessionVariables(tokens, () => root, agentId),
    accounts: {
      of: () => 'claude' as never,
      hold: async (): Promise<AccountHold | undefined> => undefined
    },
    agentOf: () => ({ turns, authStatus: async () => 'signed-in' }),
    policy: { turns: (given) => given, allows: () => allowed, accountStop: () => undefined },
    ownership: createSessionOwnership()
  })
  return { agents, contributions, events, replies, seen, tokens, open }
}

describe('Minimap-Agenten im Zusammenbau', () => {
  it('denkt mit Claude Code: nur lesend, mit dem Server `minimap` und einem Token des Agenten für die Dauer des Turns', async () => {
    const { contributions, replies, seen, tokens } = setup()
    const opened = contributions.environmentOpened(root)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    expect(replies[0]).toMatchObject({ chat: 'c1', message, text: 'Das Board.' })
    const [turn, ...more] = seen
    expect(more).toEqual([])
    expect(turn!.agent).toMatchObject({ agentId: SHIPPED_AGENT_ID, environment: root })
    const config = turn!.args[turn!.args.indexOf('--mcp-config') + 1]!
    expect(Object.keys((JSON.parse(config) as { mcpServers: object }).mcpServers)).toEqual(['minimap'])
    expect(turn!.args[turn!.args.indexOf('--allowedTools') + 1]).toBe('mcp__minimap__*')
    expect(JSON.stringify(turn!.args)).not.toContain('mma_')
    expect(turn!.stdin).toContain('Was sehe ich?')
    const [own] = await contributions.ownSessions()
    expect(own).toBe(turn!.args[turn!.args.indexOf('--session-id') + 1])
    expect(contributions.runningWork()).toEqual([])
    opened.dispose()
    tokens.dispose()
  })

  it('denkt ohne Server und Token, wenn der Schalter der Agenten-API aus ist', async () => {
    const { contributions, replies, seen } = setup({ server: false })
    contributions.environmentOpened(root)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    expect(seen[0]!.agent).toBeUndefined()
    expect(seen[0]!.args).not.toContain('--mcp-config')
  })

  it('ruft kein Modell, wenn die Regeln der Umgebung keinen Turn erlauben', async () => {
    const { agents, contributions, replies, seen } = setup({ allowed: false })
    contributions.environmentOpened(root)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    expect(seen).toEqual([])
    expect(await agents.overview(root)).toMatchObject([{ id: SHIPPED_AGENT_ID, name: 'Minimap', brain: false }])
  })

  it('hört auf Nachrichten des Menschen, nicht auf seine eigenen Antworten', async () => {
    const { contributions, events, open, replies } = setup({ allowed: false })
    contributions.environmentOpened(root)
    await vi.waitFor(() => expect(replies).toHaveLength(1))
    open.push({ chat: 'c1', id: 'zwei', text: 'Und jetzt?' })
    const received = (from: string, number: number) =>
      events.deliver({
        name: 'inbox.message-received',
        id: eventIdOf('b', number),
        at: 0,
        payload: { environment: root, message, from }
      })
    received('agent', 1)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(replies).toHaveLength(1)
    received('human', 2)
    await vi.waitFor(() => expect(replies).toHaveLength(2))
  })
})

describe('Namen der Journale', () => {
  it('hängen am Geheimnis des Rechners, am Ordner und am Agenten', async () => {
    const key = memoryTokenFile()
    const name = await journalNames(key)(root, 'assistant')
    expect(name).toMatch(/^[0-9a-f]{32}$/)
    expect(await journalNames(key)(root, 'assistant')).toBe(name)
    expect(await journalNames(key)(root, 'helper')).not.toBe(name)
    expect(await journalNames(memoryTokenFile())(root, 'assistant')).not.toBe(name)
  })

  it('gibt es nicht, wenn sich das Geheimnis nicht speichern lässt', async () => {
    const key = memoryTokenFile()
    key.failWrites = true
    expect(await journalNames(key)(root, 'assistant')).toBeUndefined()
  })
})
