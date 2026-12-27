import { vi } from 'vitest'
import { help, probe } from './test-protocol'
import { sealedReview } from '@src/main/adapters/claude-native/sealed-review'
import type { Print } from '@src/main/adapters/claude-native/access'
import { sid } from '@tests/fakes/session-id'
import { cliCallsOver } from '@tests/fakes/cli-calls'

const sessionId = 'e27bedb3-e7c3-49ad-b11b-a1a8435f1072'
const line = (data: unknown) => JSON.stringify(data) + '\n'
const init = { type: 'system', subtype: 'init', session_id: sessionId, tools: [], mcp_servers: [] }
const result = { type: 'result', session_id: sessionId, is_error: false, subtype: 'success', result: 'Antwort' }
const auth = {
  loggedIn: true,
  email: 'a@example.org',
  orgId: 'o',
  authMethod: 'claude.ai',
  apiProvider: 'firstParty',
  subscriptionType: 'pro'
}

function adapter(turn: Print) {
  const print = vi.fn<Print>(async (args, options, stdout) => {
    if (probe(args, stdout, '2.1.346', help + ' --no-session-persistence')) return { exitCode: 0, stderr: '' }
    if (args.includes('auth')) {
      stdout(JSON.stringify(auth))
      return { exitCode: 0, stderr: '' }
    }
    return turn(args, options, stdout)
  })
  return sealedReview(cliCallsOver(print), async () => true, new AbortController().signal)
}

function request() {
  return {
    sessionId: sid(sessionId),
    model: 'sonnet',
    prompt: 'Prüfen',
    allowed: () => true,
    signal: new AbortController().signal
  }
}

export { adapter, request, sessionId, line, init, result }
