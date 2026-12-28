// Teile der Typprüfung (testarchitektur/110, 111): Jede Datei beider Projekte hat genau einen Teil, auch an einem neuen Ort,
// jeder Teil läuft in `projectChecks`, und der Prüfer meldet die Fehler seines Teils und keine fremden. Globale Typen stehen nur in
// `.d.ts`, die jeder Teil lädt; sonst bliebe ein Widerspruch zwischen zwei Teilen ungemeldet.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import ts from 'typescript'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { globalTypesIn } from '../../../scripts/lib/global-types.mjs'
import { projectChecks } from '../../../scripts/lib/parallel-steps.mjs'
import { PROJECTS, heapMb, limitNotice, partFiles, partOf } from '../../../scripts/lib/typecheck-parts.mjs'

const repo = resolve(import.meta.dirname, '../../..').replaceAll('\\', '/')

/**
 * Fehler in den `.d.ts` aus `files`. Mit `skipLibCheck` meldet `tsc` sie nie, also auch keinen Widerspruch zweier `.d.ts`;
 * hier laufen sie ohne diese Option, Fehler in Paketen zählen nicht.
 */
const declarationErrors = (files: string[], options: ts.CompilerOptions) => {
  const own = files.filter((file) => file.endsWith('.d.ts'))
  const program = ts.createProgram(own, { ...options, noEmit: true, skipLibCheck: false })
  return program
    .getSourceFiles()
    .filter(({ fileName }) => own.includes(fileName))
    .flatMap((file) => program.getSemanticDiagnostics(file))
    .map(({ code, file }) => `${file?.fileName} TS${code}`)
}

/**
 * Nur solche Texte zerlegt der Test, alle Tausende wären zu langsam. Im Zweifel ja: ohne Import oder Export am Zeilenanfang
 * oder mit einem der Wörter, auch in Text und Kommentar. Jeden Teil prüft außerdem der Lauf selbst (`globalTypeErrors`).
 */
const mayBeGlobal = (text: string) =>
  !/^(?:import|export)\b/m.test(text) || /\bdeclare\s+(?:global|module)\b|^\s*\/\/\/\s*<reference/m.test(text)

const ids = PROJECTS['tsconfig.node.json'].parts.map(({ id }) => id)

describe('partOf', () => {
  it.each([
    ['src/main/index.ts', 'quellen'],
    ['electron.vite.config.ts', 'quellen'],
    ['src/neu/tests/unit.ts', 'quellen'],
    ['tests/unit/main/ipc/router.test.ts', 'tests'],
    ['tests/unit/main/neuer-ordner/a.test.ts', 'tests-main'],
    ['tests/unit/main/direkt.test.ts', 'tests-main'],
    ['tests/unit/main/settings/a.test.ts', 'quellen'],
    ['tests/unit/shared/a.test.ts', 'quellen'],
    ['tests/unit/neu/a.test.ts', 'tests'],
    ['tests/neuer-ordner/a.ts', 'tests']
  ])('ordnet %s dem Teil %s zu', (path, id) => {
    expect(partOf(PROJECTS['tsconfig.node.json'].parts, path)).toBe(id)
  })

  it.each([
    ['src/shared/failure.ts', 'web-vertrag'],
    ['tests/unit/shared/a.test.ts', 'web-vertrag'],
    ['src/renderer/src/components/ui/AppIcon.vue', 'web-ansichten'],
    ['neuer-ordner/a.vue', 'web-ansichten'],
    ['tests/unit/renderer/src/components/a.test.ts', 'web-komponententests'],
    ['.scratch/neu/prototype/a/A.vue', 'web-komponententests'],
    ['tests/unit/renderer/src/stores/a.test.ts', 'web-tests'],
    ['tests/neuer-ordner/a.ts', 'web-tests']
  ])('ordnet %s in der Oberfläche dem Teil %s zu', (path, id) => {
    expect(partOf(PROJECTS['tsconfig.web.json'].parts, path)).toBe(id)
  })
})

describe.each(['tsconfig.node.json', 'tsconfig.web.json'] as const)('Aufteilung von %s', (name) => {
  const project = PROJECTS[name]
  const ids = project.parts.map(({ id }) => id)
  const config = ts.readConfigFile(join(repo, name), (path) => ts.sys.readFile(path))
  const vue = project.vue ? [{ extension: 'vue', isMixedContent: true, scriptKind: ts.ScriptKind.Deferred }] : []
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, repo, undefined, undefined, undefined, vue)
  const { fileNames: files, options } = parsed

  it('prüft jede Datei des Projekts in genau einem Teil, und kein Teil ist leer', () => {
    const parts = ids.map((id) => partFiles(project.parts, id, files, repo))
    const wrong = files.filter((file) => parts.filter(({ checks }) => checks(file)).length !== 1)
    expect(wrong).toEqual([])
    // Was ein Teil prüft, lädt er auch.
    const notLoaded = parts.flatMap(({ roots, checks }) => {
      const loaded = new Set(roots)
      return files.filter((file) => checks(file) && !loaded.has(file))
    })
    expect(notLoaded).toEqual([])
    for (const { roots } of parts) expect(roots.length).toBeGreaterThan(100)
  })

  it('hat globale Typen und Erweiterungen fremder Module nur in .d.ts', () => {
    // Eine `.vue` prüft der Lauf selbst, hier gäbe es nur ihr Markup.
    const wrong = files
      .filter((file) => file.endsWith('.ts') && !file.endsWith('.d.ts'))
      .filter((file) => {
        const text = readFileSync(file, 'utf8')
        return mayBeGlobal(text) && globalTypesIn(ts.createSourceFile(file, text, ts.ScriptTarget.ES2023))
      })
    expect(wrong).toEqual([])
  }, 60_000)

  it('hat .d.ts, die sich nicht widersprechen', () => {
    expect(files.some((file) => file.endsWith('/src/main/build-env.d.ts'))).toBe(true)
    expect(declarationErrors(files, options)).toEqual([])
  }, 60_000)

  it('startet jeden Teil in projectChecks genau einmal, mit eigenem Stand und Reserve im Heap', () => {
    const steps = projectChecks('node', repo, { incremental: true }).filter((s) => s.project === name)
    const started = steps.map(({ args }) => args[args.findIndex((arg) => arg.endsWith('typecheck-part.mjs')) + 1])
    expect(started).toEqual(ids)
    const states = steps.map(({ args }) => args[args.indexOf('--tsBuildInfoFile') + 1])
    expect(new Set(states).size).toBe(ids.length)
    expect(steps.every(({ args }) => args.includes(`--max-old-space-size=${heapMb(project)}`))).toBe(true)
    // Die Meldung über der Grenze muss vor dem Abbruch kommen; mehr Heap verschöbe nur die Grenze.
    expect(heapMb(project) / 1024).toBe(project.limitGb + 1)
    expect(project.limitGb).toBeLessThanOrEqual(4)
  })
})

describe('globale Typen', () => {
  const parse = (text: string) => ts.createSourceFile('a.ts', text, ts.ScriptTarget.ES2023)

  it.each([
    ['declare global', 'export {}\ndeclare global {\n  interface X { a: string }\n}\n'],
    ['Erweiterung eines Pakets', `import 'vitest'\ndeclare module 'vitest' {\n  interface X { a: string }\n}\n`],
    ['Datei ohne Import und Export', 'interface X { a: string }\n'],
    ['Verweis auf globale Typen', '/// <reference types="vite/client" />\nexport {}\n'],
    ['Verweis auf eine Bibliothek', '/// <reference lib="dom" />\nexport {}\n']
  ])('erkennt: %s', (_form, text) => {
    expect(globalTypesIn(parse(text))).toBeDefined()
    expect(mayBeGlobal(text)).toBe(true)
  })

  it.each([
    ['ein gewöhnliches Modul', 'export interface X { a: string }\n'],
    ['die Wörter in Text und Kommentar', '// declare global {}\nexport const a = `\ndeclare global {}\n`\n'],
    ['einen Namensraum im Modul', 'export {}\ndeclare namespace N { const a: string }\n'],
    ['eine leere Datei', '']
  ])('lässt durch: %s', (_form, text) => {
    expect(globalTypesIn(parse(text))).toBeUndefined()
  })
})

describe('limitNotice', () => {
  it('schweigt bis zur Grenze und nennt darüber Teil und Bedarf, in der CI als Warnung', () => {
    expect(limitNotice('tests', 3 * 1024 ** 3, 3, true)).toBe('')
    expect(limitNotice('tests', 3.4 * 1024 ** 3, 3, false)).toMatch(/^Teil „tests“ der Typprüfung braucht 3,4 GB/)
    expect(limitNotice('tests', 3.4 * 1024 ** 3, 3, true)).toMatch(/^::warning::Teil „tests“/)
  })
})

describe('typecheck-part.mjs', () => {
  let root = ''
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  const check = (id: string, ...args: string[]) => {
    const script = join(repo, 'scripts/quality/typecheck-part.mjs')
    const run = spawnSync(process.execPath, [script, id, '-p', 'tsconfig.json', '--noEmit', ...args], {
      cwd: root,
      encoding: 'utf8'
    })
    const files = [...run.stdout.matchAll(/^(\S+)\(\d+,\d+\): error TS/gm)].map((match) => match[1])
    return { code: run.status, files, out: run.stdout + run.stderr }
  }
  /** Eine Datei mit einem Typfehler. */
  const broken = `export const wrong: number = 'text'\n`

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'minimap-teile-'))
    const compilerOptions = { target: 'ES2023', module: 'ESNext', moduleResolution: 'bundler', strict: true, types: [] }
    write('tsconfig.json', JSON.stringify({ compilerOptions, include: ['src/**/*.ts', 'tests/**/*.ts'] }))
    write('src/value.ts', 'export const value: number = 1\n')
    write('src/global.d.ts', 'declare const BUILT: boolean\n')
    write(
      'tests/unit/main/ipc/a.test.ts',
      `import { value } from '../../../../src/value'\nexport const a: number = value\n`
    )
    write('tests/unit/main/b.test.ts', 'export const b: boolean = BUILT\n')
    write('tests/c.test.ts', 'export const c = 1\n')
  })
  afterEach(() => rmSync(root, { recursive: true, force: true }))

  it('erkennt Modellmethoden an ihrer Deklaration auch hinter Alias und später Zuweisung', () => {
    write(
      'src/main/ports/native-agent-provider.ts',
      'export interface NativeAgentProvider { start(x: string): void; review?(): void }'
    )
    write('src/main/ports/agent-cli.ts', 'export interface CliCalls { start(route: string): void }')
    write('src/main/route.ts', "export const route = 'claude.turn'")
    write('src/main/alias.ts', "export type { NativeAgentProvider as Engine } from './ports/native-agent-provider'")
    write(
      'src/main/app/model.ts',
      `
      import type { Engine as Model } from '../alias'
      import { route } from '../route'
      import type { CliCalls } from '../ports/agent-cli'
      declare const calls: CliCalls
      const { start: execute } = calls
      execute(route)
      calls.start(route)
      calls.start('codex.probe')
      interface Special extends Model {}
      declare const sessions: { providerFor(id: string): Special }
      declare function get(): Model
      declare const cache: Map<string, Model>
      const engine = sessions.providerFor('one')
      engine.start('a')
      get().start('b')
      cache.get('two')?.review?.()
      for (const one of cache.values()) one.start('c')
      const awaited = await Promise.resolve(engine)
      awaited['start']('d')
      let next: Model
      next = get()
      const { start: launch } = next
      const { 'start': run } = next
      const alias = next.start
      const other = { start(x: string) { return x } }
      other.start('ok')
    `
    )
    write(
      'src/main/sessions/harness-runtime.ts',
      `
      import type { Engine } from '../alias'
      export function run(engine: Engine) { engine.start('ok') }
    `
    )
    const result = check('quellen', '--lib', 'es2015')
    expect(result.out.match(/NativeAgentProvider\.(?:start|review)/g), result.out).toHaveLength(8)
    expect(result.out.match(/CliCalls\.claude\.turn/g)).toHaveLength(2)
    expect(result.files).toEqual(Array(10).fill('src/main/app/model.ts'))
  })

  it('erkennt Modellmethoden über Vereinigungen und keyof, variable CLI-Wege und printClaude', () => {
    write(
      'src/main/ports/agent-cli.ts',
      `
      export interface CliCalls { start(path: string): void; run(path: string): void; prepare(path: string): void }
      export interface ClaudeProcess { printClaude?(args: string[]): void; runClaude(args: string[]): void }
      export interface NativeAgentProvider { start(): void; review(): void; signIn(): void; signOut(): void }
    `
    )
    write(
      'src/main/studio/check.ts',
      `
      import type { CliCalls as Calls, NativeAgentProvider as Provider, ClaudeProcess as Process } from '../ports/agent-cli'
      declare const engine: Provider, cli: Calls, platform: Process
      declare const key: 'start' | 'signIn', all: keyof Provider, login: 'signIn' | 'signOut'
      engine[key]()
      const viaKey = engine[all]
      const { [key]: run } = engine
      function selected<K extends keyof Provider>(p: Provider, field: K) { return p[field] }
      engine[login]()
      const unrelated = { start() {}, signIn() {} }
      unrelated[key]()
      declare const route: string, choice: 'claude.sessions' | 'claude.background'
      const { start } = cli
      start(route)
      cli.run(choice)
      cli.prepare('claude.background')
      cli.run('claude.background-answer')
      cli.prepare('codex.probe')
      const print = platform.printClaude
      const { printClaude: execute } = platform
      platform.printClaude?.([])
      platform.runClaude([])
    `
    )
    const result = check('quellen', '--lib', 'es2015')
    expect(result.out.match(/NativeAgentProvider\.(?:start|review)/g), result.out).toHaveLength(4)
    expect(result.out.match(/CliCalls\./g)).toHaveLength(4)
    expect(result.out.match(/ClaudeProcess\.printClaude/g)).toHaveLength(3)
    expect(result.files).toEqual(Array(11).fill('src/main/studio/check.ts'))
  })

  it('meldet in jedem Teil nur dessen Fehler, auch in einer Testdatei an einem neuen Ort', () => {
    write('tests/unit/main/neu/broken.test.ts', broken)
    write('tests/neu/broken.test.ts', broken)
    // Vom Teil `tests` geladen, geprüft nur von `quellen`.
    write('src/broken.ts', broken)
    write('tests/c.test.ts', `export { wrong } from '../src/broken'\n`)
    const results = ids.map((id) => check(id))
    expect(results.map(({ files }) => files)).toEqual([
      ['src/broken.ts'],
      ['tests/unit/main/neu/broken.test.ts'],
      ['tests/neu/broken.test.ts']
    ])
    expect(results.map(({ code }) => code)).toEqual([1, 1, 1])
  })

  it('prüft eine Datei, die das Projekt nur über einen Import erreicht, in dem Teil, der sie lädt', () => {
    write('fixtures/broken.ts', broken)
    write('tests/c.test.ts', `export { wrong } from '../fixtures/broken'\n`)
    expect(check('tests').files).toEqual(['fixtures/broken.ts'])
    expect(['quellen', 'tests-main'].map((id) => check(id).code)).toEqual([0, 0])
  })

  it('findet mit altem Stand den Fehler, den eine geänderte Quelle in einem Test auslöst, und meldet ihn wieder', () => {
    const incremental = ['--incremental', '--tsBuildInfoFile', '.tsbuildinfo/teil.tsbuildinfo']
    expect(check('tests', ...incremental).code).toBe(0)
    write('src/value.ts', `export const value: string = 'a'\n`)
    expect(check('tests', ...incremental).files).toEqual(['tests/unit/main/ipc/a.test.ts'])
    expect(check('tests', ...incremental)).toMatchObject({ code: 1, files: ['tests/unit/main/ipc/a.test.ts'] })
    write('src/value.ts', 'export const value: number = 2\n')
    expect(check('tests', ...incremental).code).toBe(0)
  })

  it.each([
    ['declare global', (type: string) => `export {}\ndeclare global {\n  interface X {\n    a: ${type}\n  }\n}\n`],
    ['Dateien ohne Import und Export', (type: string) => `interface X {\n  a: ${type}\n}\n`],
    [
      'declare module',
      (type: string) =>
        `import '../src/value'\ndeclare module '../src/value' {\n  interface X {\n    a: ${type}\n  }\n}\n`
    ]
  ])('meldet widersprüchliche globale Typen zweier Teile: %s', (_form, text) => {
    write('src/one.ts', text('string'))
    write('tests/two.ts', text('number'))
    expect(check('quellen')).toMatchObject({ code: 1, files: ['src/one.ts'] })
    expect(check('tests')).toMatchObject({ code: 1, files: ['tests/two.ts'] })
  })

  it('verlangt die .d.ts auch von einer Datei, die das Projekt nur über einen Import erreicht', () => {
    write('fixtures/types.ts', 'export {}\ndeclare global {\n  interface X {\n    a: string\n  }\n}\n')
    write('tests/c.test.ts', `import '../fixtures/types'\n`)
    expect(check('tests')).toMatchObject({ code: 1, files: ['fixtures/types.ts'] })
  })

  it('meldet eine Klasse in src/, die eine .d.ts unter tests/ bricht, und den Widerspruch zweier .d.ts', () => {
    write('src/global.d.ts', 'declare const BUILT: boolean\ninterface X {\n  a: string\n}\n')
    write('src/class.ts', `export class Y implements X {\n  a = 'a'\n}\n`)
    expect(check('quellen').code).toBe(0)
    write('tests/more.d.ts', 'interface X {\n  b: number\n}\n')
    const broken = check('quellen')
    expect(broken).toMatchObject({ code: 1, files: ['src/class.ts'] })
    expect(broken.out).toContain('TS2420')
    write('tests/more.d.ts', 'interface X {\n  a: number\n}\n')
    const declarations = ['src/global.d.ts', 'tests/more.d.ts'].map((path) => join(root, path).replaceAll('\\', '/'))
    expect(declarationErrors(declarations, { types: [] })).toEqual([`${declarations[1]} TS2717`])
  })

  it('scheitert, wenn sich der Stand nicht schreiben lässt', () => {
    write('.tsbuildinfo', '')
    const result = check('tests', '--incremental', '--tsBuildInfoFile', '.tsbuildinfo/teil.tsbuildinfo')
    expect(result).toMatchObject({ code: 1, out: expect.stringContaining('TS5033') })
  })

  it('meldet Syntaxfehler, eine fehlende tsconfig und einen unbekannten Teil', () => {
    write('tests/c.test.ts', 'export const c = (\n')
    expect(check('tests')).toMatchObject({ code: 1, files: expect.arrayContaining(['tests/c.test.ts']) })
    expect(check('fehlt')).toMatchObject({ code: 2, out: expect.stringContaining('typecheck-part.mjs <quellen|') })
    rmSync(join(root, 'tsconfig.json'))
    expect(check('tests')).toMatchObject({ code: 1, out: expect.stringContaining('TS5083') })
  })
})
