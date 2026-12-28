import ts from 'typescript'
import { expect, it } from 'vitest'
import { cliBypasses } from './harness-cli'

function check(text: string, file = 'studio/probe.ts') {
  return cliBypasses(ts.createSourceFile('src/main/' + file, text, ts.ScriptTarget.Latest, true))
}

it.each([
  "const path = 'claude.turn'; cli.start(path, input)",
  "function ask(){ const path='codex.turn'; c.start(path) } function probe(){ const path='codex.account'; c.prepare(path) }",
  "const route = 'codex.turn' as const; const path = route; runner.prepare?.((path), options)",
  "const { run: ask } = port; const path = 'claude.sealed-review'; ask(path, request)",
  "const key = 'start'; const route = 'antigravity.turn'; client[key](route, input)",
  'platform.printClaude?.(args, options, stdout)',
  'const { printClaude: launch } = platform; launch(args, options, stdout)',
  "port.prepare('claude.background', request)",
  "port.run('claude.background-answer', request)",
  'runPrint(file, args, options, stdout)',
  "import { runPrint as invoke } from '../adapters/platform/claude-print-process'; invoke(file, args, opts, out)",
  'const exec = platform.runPrint; exec(file, args, opts, out)',
  "spawn('claude', ['-p', input])",
  "import { spawn as launch } from 'node:child_process'; const file = 'codex'; launch(file, args)",
  "const { spawn: launch } = require('child_process'); launch('/bin/claude', args)",
  "processes['spawn']('C:/tools/claude.exe', args)",
  "const file = 'agy'; processes.execFile(file, args)"
])('erkennt den Modellstart in %s', (text) => {
  expect(check(text)).not.toHaveLength(0)
})

it.each([
  "export { claudeProvider as create } from '../adapters/claude-provider'",
  "export * from '../adapters/claude-provider'",
  "import { claudeProvider as create } from '../adapters/claude-provider'; export { create as make }",
  "import * as p from '../adapters/claude-provider'; export const make = p.claudeProvider",
  "import { claudeProvider } from '../adapters/claude-provider'; const make = claudeProvider; export default make"
])('verhindert einen weiteren Ausgang im Zusammenbau: %s', (text) => {
  expect(check(text, 'app/claude-host-parts.ts')).not.toHaveLength(0)
})

it.each([
  [
    'app/claude-host-parts.ts',
    "import { claudeProvider } from '../adapters/claude-provider'; export const local = claudeProvider(deps)"
  ],
  ['app/claude-host-parts.ts', "export type { Account } from '../adapters/claude-provider'"],
  ['adapters/gemini-provider/turns.ts', 'runPrint(file, args, options, stdout)'],
  ['adapters/codex/process.ts', "const route = 'codex.chat'; port.prepare(route, request)"],
  ['sessions/harness-commit.ts', "port.start('claude.commit-suggestion', request)"],
  ['studio/probe.ts', "const path = 'codex.account'; port.prepare(path, options)"],
  ['studio/probe.ts', "spawn('git', ['status'])"]
])('lässt erlaubte Wege in %s zu: %s', (file, text) => {
  expect(check(text, file)).toEqual([])
})

it.each([
  ['adapters/agent-programs/index.ts', 'platform.printClaude(probe.args, options, out)'],
  ['adapters/platform/agent-cli.ts', 'process.printClaude(plan.args, options, out)'],
  ['adapters/claude-cli/index.ts', "calls.prepare('claude.background', request)"]
])('gestattet ausschließlich die vorhandene Form in %s', (file, code) => {
  expect(check(code, file)).toEqual([])
  expect(check('platform.printClaude(args, options, out)', file)).not.toHaveLength(0)
  expect(check("calls.start('claude.background', request)", file)).not.toHaveLength(0)
})
