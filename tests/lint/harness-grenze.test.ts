import { expect, it } from 'vitest'
import { sources } from './quellen'
import { bypasses } from './harness-grenze'

const probe = 'src/main/studio/probe.ts'
it.each([
  "import type { CliCalls as C } from '../ports/agent-cli'; function ask(c: C) { c.start(route, input, options, read) }",
  "import type { NativeAgentProvider } from '../ports/native-agent-provider'; declare const model: NativeAgentProvider; const ask = model['start']",
  "import type { OllamaApi } from '../ports/ollama-api'; declare const local: OllamaApi; const {chat: ask} = local",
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
  [probe, 'harnessTurn(turns, input, signal); // turns.startTurn()'],
  ['src/main/sessions/harness-runtime.ts', 'backend.start(input)'],
  ['src/main/sessions/harness-review.ts', 'native.review(input)'],
  ['src/main/terminal/start-terminal.ts', "calls.prepare('claude.terminal', request)"],
  ['src/main/adapters/claude-cli/index.ts', "calls.prepare('claude.background', request)"]
])('lässt erlaubte Wege und Abfragen in %s zu: %s', (file, code) => {
  expect(bypasses(file, code)).toEqual([])
})

it('jeder Modelllauf im Hauptprozess nutzt den Harness (agent-harness/18)', { timeout: 30000 }, () => {
  expect(sources.flatMap(({ file, text }) => bypasses(file, text))).toEqual([])
})
