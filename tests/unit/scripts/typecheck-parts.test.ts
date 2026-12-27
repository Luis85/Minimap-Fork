// Teile der Typprüfung (testarchitektur/110): Jede Datei von tsconfig.node.json hat genau einen Teil, auch an einem neuen Ort,
// jeder Teil läuft in `projectChecks`, und der Prüfer meldet die Fehler seines Teils und keine fremden.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import ts from 'typescript'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { projectChecks } from '../../../scripts/lib/parallel-steps.mjs'
import { HEAP_MB, LIMIT_GB, PARTS, limitNotice, partFiles, partOf } from '../../../scripts/lib/typecheck-parts.mjs'

const repo = resolve(import.meta.dirname, '../../..').replaceAll('\\', '/')
const ids = PARTS.map(({ id }) => id)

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
    expect(partOf(path)).toBe(id)
  })
})

describe('Aufteilung von tsconfig.node.json', () => {
  const config = ts.readConfigFile(join(repo, 'tsconfig.node.json'), (path) => ts.sys.readFile(path))
  const files = ts.parseJsonConfigFileContent(config.config, ts.sys, repo).fileNames

  it('prüft jede Datei des Projekts in genau einem Teil, und kein Teil ist leer', () => {
    const parts = ids.map((id) => partFiles(id, files, repo))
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

  it('startet jeden Teil in projectChecks genau einmal, mit eigenem Stand und Reserve im Heap', () => {
    const steps = projectChecks('node', repo, { incremental: true }).filter((s) => s.project === 'tsconfig.node.json')
    const started = steps.map(({ args }) => args[args.findIndex((arg) => arg.endsWith('typecheck-part.mjs')) + 1])
    expect(started).toEqual(ids)
    const states = steps.map(({ args }) => args[args.indexOf('--tsBuildInfoFile') + 1])
    expect(new Set(states).size).toBe(ids.length)
    expect(steps.every(({ args }) => args.includes(`--max-old-space-size=${HEAP_MB}`))).toBe(true)
    // Die Meldung über der Grenze muss vor dem Abbruch kommen; mehr Heap verschöbe nur die Grenze.
    expect(HEAP_MB / 1024).toBe(LIMIT_GB + 1)
  })
})

describe('limitNotice', () => {
  it('schweigt bis zur Grenze und nennt darüber Teil und Bedarf, in der CI als Warnung', () => {
    expect(limitNotice('tests', LIMIT_GB * 1024 ** 3, true)).toBe('')
    expect(limitNotice('tests', 3.4 * 1024 ** 3, false)).toMatch(/^Teil „tests“ der Typprüfung braucht 3,4 GB/)
    expect(limitNotice('tests', 3.4 * 1024 ** 3, true)).toMatch(/^::warning::Teil „tests“/)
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

  it('meldet Syntaxfehler, eine fehlende tsconfig und einen unbekannten Teil', () => {
    write('tests/c.test.ts', 'export const c = (\n')
    expect(check('tests')).toMatchObject({ code: 1, files: expect.arrayContaining(['tests/c.test.ts']) })
    expect(check('fehlt')).toMatchObject({ code: 2, out: expect.stringContaining('typecheck-part.mjs <quellen|') })
    rmSync(join(root, 'tsconfig.json'))
    expect(check('tests')).toMatchObject({ code: 1, out: expect.stringContaining('TS5083') })
  })
})
