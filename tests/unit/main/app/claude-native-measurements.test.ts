import { expect, it, vi } from 'vitest'
import { nativeClaudeProvider } from '@src/main/adapters/claude-native'
import type { Print } from '@src/main/adapters/claude-native/access'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { APP_FILES } from '@src/main/ports/app-data'
import { createSessionEvents } from '@src/main/sessions/session-events'
import { createSessionRegister } from '@src/main/sessions/session-register'
import { absolutePath } from '@src/shared/brands'
import { cliCallsOver } from '@tests/fakes/cli-calls'
import { memoryAppData } from '@tests/fakes/app-data'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { testNativeSessions } from '@tests/fakes/native-registry'
import { help, probe } from '../adapters/claude-native/test-protocol'

const auth = {
  loggedIn: true,
  email: 'user@example.org',
  orgId: 'org',
  authMethod: 'claude.ai',
  apiProvider: 'firstParty',
  subscriptionType: 'pro'
}

function adapter(turn: () => string) {
  const print: Print = async (args, _options, stdout) => {
    if (!probe(args, stdout, '2.1.346', help)) stdout(args.includes('auth') ? JSON.stringify(auth) : turn())
    return { exitCode: 0, stderr: '' }
  }
  return nativeClaudeProvider(
    {
      id: 'linux',
      printClaude: print,
      claudeDir: () => '',
      managedSettingsDir: () => '',
      shellVariables: async () => ({})
    },
    { available: async () => true, permissions: async () => ({}) },
    undefined,
    undefined,
    undefined,
    cliCallsOver(print)
  )
}

it('erhält getrennte Zähler und Kosten je Claude-Lauf ohne unvollständiges Verbrauchsereignis', async () => {
  const root = absolutePath('/projekt')
  const history = jsonNativeHistory(nativeAppData())
  const book = createSessionRegister(storedFile(memoryAppData().appData, APP_FILES.sessionRegister), { error: vi.fn() })
  const sessions = createSessionEvents({ sessionRegister: book, environments: () => [], sink: undefined })
  let output = ''
  const provider = adapter(() => output)
  const registry = testNativeSessions(history, provider, fakeNativeFolders(), undefined, undefined, undefined, [], {
    sessions,
    sessionRegister: book
  })
  try {
    const opened = await registry.open(root)
    if ('reason' in opened) throw Error(opened.reason)
    const { sessionId } = opened.value.snapshot
    const item = registry.find(root, sessionId)
    if ('reason' in item) throw Error(item.reason)
    const init = { type: 'system', subtype: 'init', session_id: sessionId, tools: [], mcp_servers: [] }
    const result = { type: 'result', session_id: sessionId, is_error: false, subtype: 'success', result: 'Antwort' }
    const fields = [
      { usage: { input_tokens: 0 } },
      { usage: { input_tokens: -1, output_tokens: 7 }, total_cost_usd: 0 },
      { total_cost_usd: 0.125 },
      {},
      { usage: { input_tokens: 17, output_tokens: 0 } }
    ]
    for (const [index, measured] of fields.entries()) {
      output = JSON.stringify(init) + '\n' + JSON.stringify({ ...result, ...measured }) + '\n'
      const reply = await item.value.start({
        commandId: 'lauf' + index,
        sessionId,
        prompt: 'Bitte prüfen',
        references: [],
        options: { profile: 'read-only', effort: null, model: 'sonnet' }
      })
      expect(reply).toHaveProperty('value')
      await vi.waitFor(() => expect(item.value.entry.conversation.snapshot.phase).toBe('free'))
    }
    const saved = history.load()
    if ('reason' in saved) throw Error(saved.reason)
    const turns = saved.value[0]!.conversation.history
    expect(turns.flatMap((turn) => turn.events.filter((event) => event.kind === 'usage'))).toMatchObject([
      { inputTokens: 17, outputTokens: 0 }
    ])
    book.shutdown()
    expect(book.evaluations(book.get(sessionId)!)).toMatchObject([
      { inputTokens: 0, outputTokens: null, costUSD: null },
      { inputTokens: null, outputTokens: 7, costUSD: 0 },
      { inputTokens: null, outputTokens: null, costUSD: 0.125 },
      { inputTokens: null, outputTokens: null, costUSD: null },
      { inputTokens: 17, outputTokens: 0, costUSD: null }
    ])
  } finally {
    registry.dispose()
    provider.dispose()
    book.dispose()
  }
})
