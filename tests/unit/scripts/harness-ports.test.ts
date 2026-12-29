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
    'export interface CliCalls { start(way: string): void; run(way: string): void; prepare(way: string): void; stop(way: string): void }'
}
const HEAD = `import type { NativeAgentProvider } from '../ports/native'
import type { CliCalls } from '../ports/cli'
declare const engine: NativeAgentProvider
declare const calls: CliCalls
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

  it('kennt die Stellen, die dürfen, und prüft nur den Hauptprozess', () => {
    expect(found("engine.start('a')", 'sessions/harness-runtime.ts')).toEqual([])
    expect(found("calls.run('claude.commit-suggestion')", 'sessions/harness-commit.ts')).toEqual([])
    const outside = ts.createSourceFile('/r/src/shared/a.ts', '', ts.ScriptTarget.Latest)
    expect(harnessErrors(ts.createProgram([], { noLib: true }).getTypeChecker(), outside)).toEqual([])
  })
})
