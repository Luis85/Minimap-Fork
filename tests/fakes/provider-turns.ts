/**
 * Beide Anbieter der Inbox mit ihrem echten Adapter über einer simulierten CLI (agent-inbox/17): Claude Code über
 * `claude -p`, Codex über seinen App Server. Ein Test sagt nur, was das Modell tut; Format, Fehler und Prozessende
 * kommen von der jeweiligen CLI. So laufen Zustellung und Wiederanlauf im selben Test gegen beide.
 */
import { claudeTurns } from '@src/main/adapters/claude-provider/turns'
import type { AgentTurns } from '@src/main/ports/agent-provider'
import type { ClaudeProcess } from '@src/main/ports/claude-cli'
import { cliCallsOver } from './cli-calls'
import { decides, fakeCodexTurnServer } from './codex-turn-server'

/** Was das Modell in einem Turn tut; `hang`: Es antwortet nicht mehr. */
export type ModelStep = Record<string, unknown> | 'hang' | 'permission' | 'rate-limited' | 'signed-out' | 'crash'
/** Das Programm der Inbox-Werkzeuge für Turns in V2; es startet hier nie. */
const PROGRAM = process.platform === 'win32' ? 'C:\\Minimap\\minimap-inbox.exe' : '/opt/minimap/minimap-inbox'

interface SeenTurn {
  text: string
  sessionId: string
  resumed: boolean
}
type Model = (turn: SeenTurn) => ModelStep

export interface ProviderBench {
  turns: AgentTurns
  /** Die Turns, die das Modell erreicht haben. */
  seen: SeenTurn[]
  /** Die CLI kennt danach keinen ihrer Verläufe mehr. */
  forget(): void
  /** Laufende Prozesse der CLI. */
  alive(): number
}

function claudeBench(model: Model): ProviderBench {
  const seen: SeenTurn[] = []
  const sessions = new Set<string>()
  let alive = 0
  const run: NonNullable<ClaudeProcess['printClaude']> = async (args, options, stdout) => {
    const write = (value: object) => stdout(JSON.stringify(value) + '\n')
    const ended = (exitCode: number, stderr = '') => ({ exitCode, stderr })
    if (args.includes('auth')) {
      write({ loggedIn: true, authMethod: 'claude.ai', apiProvider: 'firstParty' })
      return ended(0)
    }
    const resumed = args.includes('--resume')
    const sessionId = args[args.indexOf(resumed ? '--resume' : '--session-id') + 1]!
    if (resumed && !sessions.has(sessionId)) return ended(1, 'No conversation found with session ID: ' + sessionId)
    sessions.add(sessionId)
    const turn = { text: options.stdin, sessionId, resumed }
    seen.push(turn)
    write({ type: 'system', subtype: 'init', session_id: sessionId })
    const step = model(turn)
    if (step === 'hang') {
      alive++
      await new Promise<void>((resolve) => {
        if (options.signal.aborted) resolve()
        options.signal.addEventListener('abort', () => resolve(), { once: true })
      })
      alive--
      return { reason: 'canceled' }
    }
    if (step === 'crash') return ended(1)
    const result = { type: 'result', is_error: false, session_id: sessionId }
    if (step === 'rate-limited') write({ ...result, is_error: true, errors: ['API Error: 429 Too Many Requests'] })
    else if (step === 'signed-out') write({ ...result, is_error: true, errors: ['Not logged in'] })
    else if (step === 'permission')
      write({ ...result, permission_denials: [{}], structured_output: { kind: 'no_reply' } })
    else write({ ...result, structured_output: step })
    return ended(step === 'rate-limited' || step === 'signed-out' ? 1 : 0)
  }
  const policy = { available: async () => true, permissions: async () => ({}), managedMcpCommand: async () => PROGRAM }
  const turns = claudeTurns(cliCallsOver(run), policy)
  return { turns, seen, forget: () => sessions.clear(), alive: () => alive }
}

/** Was Codex in diesem Turn abweist: in V2 eine Rückfrage eines MCP-Servers, ohne Shell ein Pfad außerhalb, sonst ein Befehl. */
async function refused(turn: Parameters<ReturnType<typeof decides>>[0]) {
  if (turn.env['MINIMAP_INBOX_TURN']) await turn.ask('mcpServer/elicitation/request')
  else if (JSON.stringify(turn.thread).includes('minimap_folder')) turn.reachOutside()
  else await turn.ask('item/commandExecution/requestApproval')
}

function codexBench(model: Model): ProviderBench {
  const seen: SeenTurn[] = []
  const known = new Set<string>()
  const server = fakeCodexTurnServer({
    async model(turn) {
      const { text, threadId } = turn
      const seenTurn = { text, sessionId: threadId, resumed: known.has(threadId) }
      known.add(threadId)
      seen.push(seenTurn)
      const step = model(seenTurn)
      if (step === 'hang') return
      if (step === 'crash') turn.crash()
      else if (step === 'rate-limited') turn.complete({ message: 'x', codexErrorInfo: 'usageLimitExceeded' })
      else if (step === 'signed-out') turn.complete({ message: 'x', codexErrorInfo: 'unauthorized' })
      else if (step === 'permission') {
        await refused(turn)
        decides({ kind: 'no_reply' })(turn)
      } else decides(step)(turn)
    }
  })
  return {
    turns: server.turns({ inboxProgram: async () => PROGRAM }),
    seen,
    forget: () => server.threads.clear(),
    alive: server.alive
  }
}

export const inboxProviders = [
  { provider: 'claude-code', bench: claudeBench },
  { provider: 'codex', bench: codexBench }
] as const
