import { expect, it } from 'vitest'
import { sources } from './quellen'
import { bypasses } from './harness-grenze'

const probe = 'src/main/studio/probe.ts'
it.each([
  'const provider = sessions.providerFor(id); provider.start(input)',
  "import type { NativeAgentProvider as P } from '../ports/native-agent-provider'; function ask(model: P) { model.start(input) }",
  'const model = x as NativeAgentProvider; model.start(input)',
  'function ask({ engine: model }: { engine: NativeAgentProvider }) { model.start(input) }',
  'function ask(x: unknown) { (x as NativeAgentProvider).start(input) }',
  'function ask({ native: model }: { native: NativeAgentProvider }) { model.start(input) }',
  'const { native: model } = registry.resolve(id)!; model?.review?.(input)',
  "import type { CliCalls as C } from '../ports/agent-cli'; function ask(c: C) { c.start(route, input, options, read) }",
  "import type { NativeAgentProvider } from '../ports/native-agent-provider'; declare const model: NativeAgentProvider; const ask = model['start']",
  "import type { OllamaApi } from '../ports/ollama-api'; declare const local: OllamaApi; const {chat: ask} = local",
  'function ask(c: CliCalls) { const client = c.forAccount?.(id) ?? c; client.start(route, input, options, read) }',
  'function ask(c: CliCalls) { c.forAccount?.(id)?.start(route, input, options, read) }',
  'function ask(p: NativeAgentProvider) { (p).start(input) }',
  'const p = registry.resolve(id)?.native!; p.start(input)',
  "const key = 'start' as const; function ask(p: NativeAgentProvider) { p[key](input) }",
  'function ask(c: CliCalls, key: string) { const call = c[key] }',
  'function ask(p: OllamaApi, key: string) { p[key](input) }',
  "function ask(p: NativeAgentProvider, method: 'signIn' | 'start') { p[method](input) }",
  'const review = providers.resolve(id)?.native?.review',
  'const agent = providers.resolve(id)?.native; const check = agent.review',
  'function ask({ start: run }: CliCalls) { run(route, options) }',
  'function ask(client: CliCalls) { const cli = client; cli.start(route, options) }',
  "function ask({ prepare }: CliCalls) { prepare('codex.probe'); prepare('codex.turn') }",
  "port.prepare('codex.turn', request)",
  "runner.run('claude.sealed-review', request)",
  "import provider = require('../../main/adapters/codex/provider')",
  'turns?.startTurn(input, signal)',
  'const { startTurn: run } = x',
  "export { createCodex as run } from '../adapters/codex/provider'",
  "const ask = import('@src/main/adapters/ollama/http')",
  "import { nativeClaudeProvider } from '../adapters/claude-native'",
  "const start = require('../adapters/claude-provider/turns')"
])('erkennt den direkten Weg zum Modell in %s', (code) => {
  expect(bypasses(probe, code)).not.toHaveLength(0)
})

it.each([
  [probe, "import type { CliCalls } from '../ports/agent-cli'; calls.programs.locate('claude')"],
  [probe, "import type { OllamaApi } from '../ports/ollama-api'; api.show(name)"],
  [probe, "import type { NativeAgentProvider } from '../ports/native-agent-provider'; provider.capabilities()"],
  [probe, "function account({ prepare }: CliCalls) { prepare('codex.account') }"],
  [probe, "function login(p: NativeAgentProvider, method: 'signIn' | 'signOut' | 'cancelSignIn') { p[method]() }"],
  [probe, 'harnessTurn(turns, input, signal); // turns.startTurn()'],
  ['src/main/sessions/harness-runtime.ts', 'backend.start(input)'],
  ['src/main/sessions/harness-review.ts', 'native.review(input)'],
  ['src/main/terminal/start-terminal.ts', "calls.prepare('claude.terminal', request)"],
  ['src/main/adapters/claude-cli/index.ts', "calls.prepare('claude.background', request)"]
])('lässt erlaubte Wege und Abfragen in %s zu: %s', (file, code) => {
  expect(bypasses(file, code)).toEqual([])
})

// Gleich große Gruppen halten die Laufzeit je Gegenprobe auch auf kleinen Rechnern kurz.
const main = sources.filter(({ file }) => file.startsWith('src/main/'))
const parts = 8
it.each(Array.from({ length: parts }, (_, index) => index))(
  'jeder Modelllauf im Hauptprozess nutzt den Harness (agent-harness/18), Teil %i',
  { timeout: 30000 },
  (part) => {
    const files = main.filter((_, index) => index % parts === part)
    expect(files.flatMap(({ file, text }) => bypasses(file, text))).toEqual([])
  }
)

it('erlaubt dem Commit-Harness keinen zweiten Dienstaufruf', () => {
  const code = "function ask(c: CliCalls) { c.run('claude.sessions', input) }"
  expect(bypasses('src/main/sessions/harness-commit.ts', code)).not.toHaveLength(0)
})
