// Die Diagramm-Kommandos des Skills `explain-system`, dazu das Bündel: Damit zeichnet ein Agent im frischen Klon.
import { execFile } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { findBrowser } from '../../../scripts/diagrams/browser.mjs'
import { BUNDLE, bundleDiagrams } from '../../../scripts/diagrams/bundle.mjs'
import { runDiagrams } from '../../../scripts/diagrams/cli.mjs'

let folder: string
let file: string

/** Im Prozess und ohne Browser: Die Bilder bleiben SVG. */
async function run(...args: string[]): Promise<{ code: number; result: Record<string, unknown> }> {
  const { exitCode, result } = await runDiagrams(args, null)
  return { code: exitCode, result }
}

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'minimap-diagrams-test-'))
  const { result } = await run('docs', 'c4')
  file = join(folder, 'shop.json')
  await writeFile(file, JSON.stringify(result['example']))
})
afterAll(() => rm(folder, { recursive: true, force: true }))

describe('Diagramm-Kommandos', () => {
  it('das Bündel passt zum Quelltext (sonst: npm run diagrams:build)', async () => {
    expect((await readFile(resolve(BUNDLE), 'utf8')) === (await bundleDiagrams())).toBe(true)
  })

  it('das Bündel läuft in einem Ordner ohne node_modules', async () => {
    const program = join(folder, 'diagrams.mjs')
    await copyFile(resolve(BUNDLE), program)
    const { stdout } = await promisify(execFile)(process.execPath, [program, 'types'], { cwd: folder })
    expect(JSON.parse(stdout)).toMatchObject({ types: [{ id: 'c4' }, { id: 'mermaid' }] })
  })

  it('check nennt Belege, die es im Projekt nicht gibt, und wird mit ihnen gut', async () => {
    const before = await run('check', file, '--root', folder)
    expect(before.code).toBe(1)
    expect(before.result['sources']).toEqual([
      { diagram: 'main', id: 'shop', source: 'README.md:1', problem: 'no_file' },
      { diagram: 'main', id: 'web', source: 'web/main.ts:1', problem: 'no_file' },
      { diagram: 'main', id: 'api', source: 'api/server.ts:12', problem: 'no_file' }
    ])
    await Promise.all(['web', 'api'].map((name) => mkdir(join(folder, name))))
    await writeFile(join(folder, 'README.md'), '# Shop\n')
    await writeFile(join(folder, 'web/main.ts'), '1\n')
    await writeFile(join(folder, 'api/server.ts'), '1\n'.repeat(11))
    expect((await run('check', file, '--root', folder)).result['sources']).toMatchObject([
      { id: 'api', problem: 'no_such_line' }
    ])
    await writeFile(join(folder, 'api/server.ts'), '1\n'.repeat(12))
    expect(await run('check', file, '--root', folder)).toMatchObject({ code: 0, result: { ok: true, sources: [] } })
  })

  // Gewollt: Zieht eine belegte Datei um, ist die Story veraltet, und dieser Test nennt die Stelle.
  it('die Story über Minimap ist gültig und jeder Beleg steht im Projekt', async () => {
    const checked = await run('check', resolve('docs/diagramme/minimap.diagrams.json'), '--root', resolve('.'))
    expect(checked).toMatchObject({ code: 0, result: { sources: [] } })
  })

  it('render und story schreiben ohne Browser SVG und sagen es', async () => {
    const out = join(folder, 'out')
    const drawn = await run('render', file, '--view', 'containers', '--focus', 'orders', '--out', join(out, 'a.png'))
    expect(drawn).toEqual({ code: 0, result: { ok: true, file: join(out, 'a.svg'), png: 'no_browser' } })
    const told = await run('story', file, '--out', out)
    expect(told).toMatchObject({ code: 0, result: { ok: true, page: join(out, 'index.html') } })
    expect((await readdir(out)).sort()).toEqual(['a.svg', 'index.html', 'step-01.svg'])
  })

  it('nennt einen Fehler der Datei mit Exit 1 und einen falschen Aufruf mit Exit 2', async () => {
    const wrong = await run('render', file, '--view', 'x', '--out', 'a.svg')
    expect(wrong).toMatchObject({ code: 1, result: { problem: { path: '/view', rule: 'unknown_view' } } })
    for (const args of [[], ['render', file], ['check'], ['docs', 'x'], ['story', file, '--out', 'o', '--theme', 'x']])
      expect((await run(...args)).code, args.join(' ')).toBe(2)
  })
})

describe('Browser für PNG', () => {
  it('nimmt den eigenen Pfad zuerst, sonst den ersten vorhandenen', () => {
    const edge = join('C:/P', 'Microsoft/Edge/Application/msedge.exe')
    const env = { ProgramFiles: 'C:/P' }
    expect(findBrowser('win32', env, (path) => path === edge)).toBe(edge)
    expect(findBrowser('win32', { ...env, MINIMAP_DIAGRAM_BROWSER: 'X' }, () => true)).toBe('X')
    expect(findBrowser('linux', { PATH: '' }, () => true)).toBeUndefined()
    expect(findBrowser('darwin', {}, (path) => path.includes('Chrome'))).toContain('Google Chrome')
  })
})
