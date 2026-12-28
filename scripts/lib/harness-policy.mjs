// agent-harness/18: Gemeinsame Grenzen für Syntax- und Typprüfung. Pfade relativ zu src/main.
export const portFiles = new Map([
  ['NativeAgentProvider.start', ['sessions/harness-runtime.ts']],
  ['NativeAgentProvider.review', ['sessions/harness-review.ts']],
  ['AgentTurns.startTurn', ['ports/harness-turn.ts']],
  ['OllamaApi.chat', ['adapters/ollama/run.ts', 'adapters/ollama/agent-turns.ts']]
])

// E72: Nur der bestehende Hintergrundstart darf den Weg unmittelbar vorbereiten.
// Die Antwort geht über startPrint, nicht über einen weiteren direkten CLI-Aufruf.
const routes = new Map([
  ['claude.commit-suggestion', 'sessions/harness-commit.ts:start'],
  ['claude.chat', null],
  ['claude.sealed-review', null],
  ['claude.turn', null],
  ['claude.autopilot', null],
  ['claude.background', 'adapters/claude-cli/index.ts:prepare'],
  ['claude.background-answer', null],
  ['codex.chat', 'adapters/codex/process.ts:prepare'],
  ['codex.turn', 'adapters/codex/agent-turns.ts:prepare'],
  ['antigravity.turn', null]
])

export const modelRoute = (path) => routes.has(path)
export const cliMethods = new Set(['start', 'run', 'prepare'])

const terminal = new Map([
  ['terminal/start-terminal.ts', 'claude.terminal'],
  ['ipc/routes/terminal.ts', 'claude.terminal'],
  ['adapters/codex/terminal.ts', 'codex.terminal'],
  ['adapters/gemini-provider/interactive.ts', 'antigravity.terminal']
])

// Nur die Bindung eines Kontos und die unteren Enden der Adapter reichen variable Wege weiter.
const forwarding = new Map([
  ['adapters/claude-account/index.ts', cliMethods],
  ['adapters/claude-cli/index.ts', new Set(['run'])],
  ['adapters/turn-stream.ts', new Set(['start'])],
  ['adapters/claude-native/request.ts', new Set(['start'])]
])

export function cliAllowed(file, method, path) {
  if (path === undefined) return forwarding.get(file)?.has(method) ?? false
  if (modelRoute(path)) return routes.get(path) === file + ':' + method
  if (method === 'run') return path === 'claude.sessions' && file !== 'sessions/harness-commit.ts'
  if (method !== 'prepare') return false
  return (
    terminal.get(file) === path ||
    /^(?:claude\.sign-in|codex\.(?:sign-in|account|probe|quota)|antigravity\.(?:probe|quota))$/.test(path)
  )
}

// Die Plattform führt den fertigen Plan aus. Die Versions- und Hilfeprobe hat keinen Prompt.
export function printCall(file, args) {
  return (
    (file === 'adapters/agent-programs/index.ts' && args === 'probe.args') ||
    (file === 'adapters/platform/agent-cli.ts' && args === 'plan.args')
  )
}
