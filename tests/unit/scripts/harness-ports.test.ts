/**
 * Die Typregel „kein Lauf zum Modell am Harness vorbei“ (agent-harness/18) an kleinen Programmen im Speicher. Dass die
 * Typprüfung sie über den echten Hauptprozess fährt, zeigt `typecheck-parts.test.ts` im Kindprozess.
 */
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { harnessErrors } from '../../../scripts/lib/harness-ports.mjs'

const MAIN = '/r/src/main/'
const ports = {
  'ports/native.ts':
    'export interface NativeAgentProvider { start(a: string): void; review?(a: string): void; close(): void }',
  'ports/cli.ts':
    'export interface CliCalls { start(way: string): void; run(way: string): void; prepare(way: string): void; stop(way: string): void } export interface ClaudeProcess { printClaude(args: string): void }'
}
const HEAD = `import type { NativeAgentProvider } from '${MAIN}ports/native'
import type { CliCalls, ClaudeProcess } from '${MAIN}ports/cli'
declare const engine: NativeAgentProvider
declare const calls: CliCalls
declare const processPort: ClaudeProcess
declare const probe: { args: string }, plan: { args: string }
`

/** Was die Regel in `file` mit diesem Text meldet, ohne den gleichen Schluss jeder Meldung. */
function found(text: string, file = 'app/probe.ts'): string[] {
  const texts = new Map(Object.entries({ ...ports, [file]: HEAD + text }).map(([name, body]) => [MAIN + name, body]))
  const host: ts.CompilerHost = {
    ...{ getDefaultLibFileName: () => 'lib.d.ts', getCurrentDirectory: () => '/r', getNewLine: () => '\n' },
    ...{ getCanonicalFileName: (name) => name, useCaseSensitiveFileNames: () => true, writeFile: () => undefined },
    fileExists: (name) => texts.has(name),
    readFile: (name) => texts.get(name),
    getSourceFile: (name, target) => {
      const body = texts.get(name)
      return body === undefined ? undefined : ts.createSourceFile(name, body, target, true)
    }
  }
  const options = {
    noLib: true,
    strict: true,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler
  }
  const program = ts.createProgram([...texts.keys()], options, host)
  const source = program.getSourceFile(MAIN + file)!
  return harnessErrors(program.getTypeChecker(), source).map(({ messageText }) => String(messageText).split(' ')[0]!)
}

describe('harnessErrors', () => {
  it.each([
    ['ein direkter Aufruf', "engine.start('a')"],
    ['eine Vereinigung', "declare const key: 'start' | 'close'; engine[key]"],
    ['ein beschränkter Typparameter', "function go<K extends 'start' | 'close'>(k: K) { return engine[k] }"],
    ['ein fester Schlüssel', "engine['start']('a')"],
    ['ein Schlüssel aus einer Konstante', "const key = 'start' as const; engine[key]('a')"],
    ['eine umbenannte Eigenschaft', "const { start: go } = engine; go('a')"],
    ['ein berechneter Name beim Zerlegen', "const { ['start']: go } = engine; go('a')"],
    [
      'eine Kopie unter eigenem Typ',
      "const other: Pick2 = engine; other.start('a'); interface Pick2 extends NativeAgentProvider {}"
    ]
  ])('meldet %s', (_case, text) => {
    expect(found(text)).toEqual(['NativeAgentProvider.start'])
  })

  it.each([
    ['eine andere Methode desselben Ports', 'engine.close()'],
    ['eine gleichnamige Methode ohne Port', "const own = { start(a: string) {} }; own.start('a')"],
    ['die Frage, ob es die Prüfung gibt', 'const missing = !engine.review'],
    ['ein Aufruf ohne Argument', 'declare const go: () => void; go()'],
    ['ein Weg, der kein Modell ruft', "calls.start('claude.version')"],
    ['eine andere Methode der Aufrufe', "calls.stop('claude.chat')"]
  ])('lässt %s zu', (_case, text) => {
    expect(found(text)).toEqual([])
  })

  it('meldet einen festen Modellweg der Kommandozeile, auch aus dem Port gelöst', () => {
    expect(found("calls.run('claude.chat')")).toEqual(['CliCalls.claude.chat'])
    expect(found("const { prepare: ready } = calls; ready('codex.turn')")).toContain('CliCalls.codex.turn')
  })

  it('erkennt auch keyof und mehrdeutige CLI-Methoden vor dem Aufruf', () => {
    expect(found('declare const key: keyof NativeAgentProvider; engine[key]')).toEqual([
      expect.stringMatching(/^NativeAgentProvider\.(start|review)$/)
    ])
    expect(found("declare const key: 'start' | 'prepare'; const fn = calls[key]")).toEqual([
      expect.stringMatching(/^CliCalls\.(start|prepare)$/)
    ])
  })

  it('erlaubt variable Wege nur an den vorgesehenen Übergaben', () => {
    const text = 'declare const path: string; calls.start(path)'
    expect(found(text)).toEqual(['CliCalls.start(variabel)'])
    expect(found(text, 'adapters/turn-stream.ts')).toEqual([])
    expect(found("calls.prepare('claude.background')", 'adapters/claude-cli/index.ts')).toEqual([])
    expect(found("calls.prepare('claude.background-answer')", 'adapters/claude-cli/index.ts')).toEqual([
      'CliCalls.claude.background-answer'
    ])
  })

  it('erlaubt dem Startdienst nur die interne Vorbereitung von path in start und run', () => {
    const internal = (method: string, arg = 'path') =>
      found(
        `const { prepare } = calls; const service = { ${method}(path: string, other: string) { prepare(${arg}) } }`,
        'cli-calls/index.ts'
      )
    expect(internal('start')).toEqual([])
    expect(internal('run')).toEqual([])
    expect(internal('stop')).toEqual(['CliCalls.prepare(variabel)'])
    expect(internal('start', 'other')).toEqual(['CliCalls.prepare(variabel)'])
  })

  it('begrenzt printClaude auf die jeweilige Übergabe und die Verfügbarkeitsfrage', () => {
    const probe = 'processPort.printClaude(probe.args)'
    const plan = 'processPort.printClaude(plan.args)'
    const platform = 'adapters/platform/agent-cli.ts'
    const environment = 'mcp-endpoint/environment.ts'
    expect(found(probe)).toEqual(['ClaudeProcess.printClaude'])
    expect(found(probe, 'adapters/agent-programs/index.ts')).toEqual([])
    expect(found(plan, platform)).toEqual([])
    expect(found(probe, platform)).toEqual(['ClaudeProcess.printClaude'])
    expect(found('!processPort.printClaude')).toEqual([])
    expect(found('const { printClaude } = processPort', environment)).toEqual([])
    expect(found('const { printClaude: run } = processPort', environment)).toEqual(['ClaudeProcess.printClaude'])
    expect(found('const run = processPort.printClaude')).toEqual(['ClaudeProcess.printClaude'])
  })

  it('kennt die Stellen, die dürfen, und prüft nur den Hauptprozess', () => {
    expect(found("engine.start('a')", 'sessions/harness-runtime.ts')).toEqual([])
    expect(found("calls.start('claude.commit-suggestion')", 'sessions/harness-commit.ts')).toEqual([])
    expect(found("calls.run('claude.commit-suggestion')", 'sessions/harness-commit.ts')).toEqual([
      'CliCalls.claude.commit-suggestion'
    ])
    expect(found("engine.start('a')", 'app/probe.d.ts')).toEqual([])
    const outside = ts.createSourceFile('/r/src/shared/a.ts', '', ts.ScriptTarget.Latest)
    expect(harnessErrors(ts.createProgram([], { noLib: true }).getTypeChecker(), outside)).toEqual([])
  })
})
