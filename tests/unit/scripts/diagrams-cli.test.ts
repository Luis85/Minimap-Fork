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
import { changedSince, type Changes } from '../../../scripts/diagrams/sources.mjs'

let folder: string
let file: string

/** Was sich seit dem Stand der Datei geändert hat; die Tests hängen so nicht am Git dieses Klons. */
let changes: Changes = { state: 'no_git' }

/** Im Prozess und ohne Browser: Die Bilder bleiben SVG. */
async function run(...args: string[]): Promise<{ code: number; result: Record<string, unknown> }> {
  const { exitCode, result } = await runDiagrams(args, null, async () => changes)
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
    expect(before.result['missingSources']).toEqual([
      { diagram: 'main', id: 'shop', source: 'README.md:1', problem: 'no_file' },
      { diagram: 'main', id: 'web', source: 'web/main.ts:1', problem: 'no_file' },
      { diagram: 'main', id: 'api', source: 'api/server.ts:12', problem: 'no_file' },
      { diagram: 'main', id: 'orders', source: 'web/main.ts:1', problem: 'no_file' }
    ])
    await Promise.all(['web', 'api'].map((name) => mkdir(join(folder, name))))
    await writeFile(join(folder, 'README.md'), '# Shop\n')
    await writeFile(join(folder, 'web/main.ts'), '1\n')
    await writeFile(join(folder, 'api/server.ts'), '1\n'.repeat(11))
    expect((await run('check', file, '--root', folder)).result['missingSources']).toMatchObject([
      { id: 'api', problem: 'no_such_line' }
    ])
    await writeFile(join(folder, 'api/server.ts'), '1\n'.repeat(12))
    expect(await run('check', file, '--root', folder)).toMatchObject({
      code: 0,
      result: { ok: true, missingSources: [], checkedSources: 4 }
    })
  })

  it('check nennt Mängel im Bild mit Sicht und Teil, ohne daran zu scheitern', async () => {
    const example = JSON.parse(await readFile(file, 'utf8'))
    const { main } = example.diagrams
    main.elements[3].description = 'Sehr lange Beschreibung, die nie im Leben in drei Zeilen passt. '.repeat(4).trim()
    main.elements[4].label = 'Bestellschnittstellenverwaltung'
    const many = Array.from({ length: 6 }, (_none, index) => ({ ...main.elements[2], id: `s${index}` }))
    main.elements.push(...many)
    main.views[2].members.push(...many.map(({ id }) => id))
    const wide = join(folder, 'wide.json')
    await writeFile(wide, JSON.stringify(example))
    const { code, result } = await run('check', wide, '--root', folder)
    expect(code).toBe(0)
    expect(result['pictureHints']).toEqual([
      { diagram: 'main', view: 'containers', rule: 'text_cut', target: 'web' },
      { diagram: 'main', view: 'containers', rule: 'word_broken', target: 'api' },
      { diagram: 'main', view: 'order', rule: 'too_wide' },
      { diagram: 'main', view: 'order', rule: 'text_cut', target: 'web' },
      { diagram: 'main', view: 'order', rule: 'word_broken', target: 'api' }
    ])
    expect((await run('check', file, '--root', folder)).result['pictureHints']).toEqual([])
  })

  it('check zeigt den Text jeder belegten Zeile und merkt eine ohne Wörter an', async () => {
    const { result } = await run('check', file, '--root', folder)
    expect(result['sources']).toEqual([
      { diagram: 'main', id: 'shop', source: 'README.md:1', text: '# Shop' },
      { diagram: 'main', id: 'web', source: 'web/main.ts:1', text: '1', hint: 'line_without_words' },
      { diagram: 'main', id: 'api', source: 'api/server.ts:12', text: '1', hint: 'line_without_words' },
      { diagram: 'main', id: 'orders', source: 'web/main.ts:1', text: '1', hint: 'line_without_words' }
    ])
  })

  it('check meldet Belege in seither geänderten Dateien als Hinweis und sagt, wenn es das nicht weiß', async () => {
    changes = { state: 'known', paths: new Set(['README.md', 'other.md']) }
    expect(await run('check', file, '--root', folder)).toMatchObject({
      code: 0,
      result: { changes: { state: 'known' }, staleSources: [{ diagram: 'main', id: 'shop', source: 'README.md:1' }] }
    })
    changes = { state: 'unknown_revision' }
    expect((await run('check', file, '--root', folder)).result).toMatchObject({
      changes: { since: 'abc1234', state: 'unknown_revision' },
      staleSources: []
    })
  })

  // Gewollt: Zieht eine belegte Datei um, ist die Story veraltet, und dieser Test nennt die Stelle.
  it('die Story über Minimap ist gültig und jeder Beleg steht im Projekt', async () => {
    const checked = await run('check', resolve('docs/diagramme/minimap.diagrams.json'), '--root', resolve('.'))
    expect(checked).toMatchObject({ code: 0, result: { missingSources: [] } })
  })

  it('render und story schreiben ohne Browser SVG und sagen es', async () => {
    const out = join(folder, 'out')
    const drawn = await run('render', file, '--view', 'containers', '--focus', 'orders', '--out', join(out, 'a.png'))
    expect(drawn).toEqual({ code: 0, result: { ok: true, file: join(out, 'a.svg'), png: 'no_browser' } })
    const told = await run('story', file, '--out', out)
    expect(told).toMatchObject({ code: 0, result: { ok: true, page: join(out, 'index.html') } })
    expect((await readdir(out)).sort()).toEqual(['a.svg', 'index.html', 'step-01.svg', 'step-02.svg'])
  })

  it('nennt einen Fehler der Datei mit Exit 1 und einen falschen Aufruf mit Exit 2', async () => {
    const wrong = await run('render', file, '--view', 'x', '--out', 'a.svg')
    expect(wrong).toMatchObject({ code: 1, result: { problem: { path: '/view', rule: 'unknown_view' } } })
    for (const args of [[], ['render', file], ['check'], ['docs', 'x'], ['story', file, '--out', 'o', '--theme', 'x']])
      expect((await run(...args)).code, args.join(' ')).toBe(2)
  })
})

describe('Änderungen seit dem Stand eines Diagramms', () => {
  it('nennt geänderte und neue Dateien ab dem Projektordner, sonst was fehlt', async () => {
    const repo = await mkdtemp(join(tmpdir(), 'minimap-diagrams-git-'))
    const git = async (...args: string[]) =>
      (await promisify(execFile)('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args])).stdout
    try {
      expect(await changedSince(repo, 'abc1234')).toEqual({ state: 'no_git' })
      await git('init', '-q')
      await mkdir(join(repo, 'app'))
      for (const name of ['app/ä.ts', 'app/same.ts', 'top.ts']) await writeFile(join(repo, name), 'a\n')
      await git('add', '.')
      await git('commit', '-q', '-m', 'x')
      const revision = (await git('rev-parse', '--short', 'HEAD')).trim()
      for (const name of ['app/ä.ts', 'app/new.ts', 'top.ts']) await writeFile(join(repo, name), 'changed\n')
      const paths = new Set(['app/ä.ts', 'app/new.ts', 'top.ts'])
      expect(await changedSince(repo, revision)).toEqual({ state: 'known', paths })
      expect(await changedSince(join(repo, 'app'), revision)).toEqual({
        state: 'known',
        paths: new Set(['ä.ts', 'new.ts'])
      })
      for (const unknown of ['0123456', '--output=x'])
        expect(await changedSince(repo, unknown)).toEqual({ state: 'unknown_revision' })
    } finally {
      await rm(repo, { recursive: true, force: true })
    }
    // Viele Git-Aufrufe nacheinander; auf einem ausgelasteten Rechner reichen 5 Sekunden nicht.
  }, 30_000)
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

it('liefert ein UML-Beispiel, prüft es und schreibt ein Whiteboard genau einmal', async () => {
  const input = join(folder, 'board.json')
  const output = join(folder, 'boards', 'example.canvas')
  expect((await run('uml')).result['kinds']).toHaveLength(14)
  expect((await run('uml', 'other')).code).toBe(2)
  const { result } = await run('uml', 'sequence')
  await writeFile(input, JSON.stringify(result['example']))
  expect((await run('whiteboard', input)).code).toBe(0)
  expect((await run('whiteboard', input, '--out', input)).code).toBe(2)
  expect((await run('whiteboard', input, '--out', output)).code).toBe(0)
  const original = await readFile(output, 'utf8')
  expect(JSON.parse(original)).toMatchObject({ metadata: { minimap: { uml: 'sequence' } } })
  expect((await run('whiteboard', input, '--out', output)).code).toBe(2)
  expect(await readFile(output, 'utf8')).toBe(original)
  await writeFile(input, '{}')
  expect((await run('whiteboard', input)).code).toBe(1)
})

describe('Zusammenarbeit am Architekturboard', () => {
  const example = 'docs/diagramme/whiteboard.architecture.json'
  it('prüft, exportiert, vergleicht und behält die Notiz der Architektin in einer neuen Fassung', async () => {
    const a = join(folder, 'A.canvas'),
      b = join(folder, 'B.canvas'),
      draft = join(folder, 'B.json')
    expect(await run('architecture', example)).toMatchObject({ code: 0, result: { round: 1, open: ['D1'] } })
    expect((await run('architecture', example, '--out', a)).code).toBe(0)
    const doc = JSON.parse(await readFile(a, 'utf8'))
    const note = { id: 'human', type: 'text', x: -100, y: 800, width: 150, height: 90, text: 'Offline prüfen' }
    doc.nodes.push(note)
    await writeFile(a, JSON.stringify(doc))
    expect(await run('review', a, '--out', draft)).toMatchObject({
      code: 0,
      result: { edits: [{ id: 'human', after: note.text }] }
    })
    const next = JSON.parse(await readFile(draft, 'utf8'))
    next.questions[0].decision = { choice: 'Eigenes Board', by: 'Architektin', reason: 'Direkt vergleichbar' }
    await writeFile(draft, JSON.stringify(next))
    expect(await run('architecture', draft, '--from', a, '--out', b)).toMatchObject({
      code: 0,
      result: { round: 2, open: [] }
    })
    expect(JSON.parse(await readFile(b, 'utf8')).nodes).toContainEqual(note)
    expect((await run('architecture', example, '--out', a)).code).toBe(2)
    expect(JSON.parse(await readFile(a, 'utf8'))).toEqual(doc)
    expect((await run('review', b, '--out', draft)).code).toBe(2)
  })
  it('stoppt bei konkurrierendem Text und erklärt den betroffenen Knoten', async () => {
    const a = join(folder, 'Konflikt.canvas'),
      draft = join(folder, 'Konflikt.json')
    await run('architecture', example, '--out', a)
    const doc = JSON.parse(await readFile(a, 'utf8'))
    doc.nodes.find((n: { id: string }) => n.id === 'context:agent').text = 'Architekt'
    await writeFile(a, JSON.stringify(doc))
    const next = JSON.parse(await readFile(example, 'utf8'))
    next.c4.elements[1].label = 'Team'
    await writeFile(draft, JSON.stringify(next))
    expect(await run('architecture', draft, '--from', a)).toMatchObject({
      code: 1,
      result: { problem: { rule: 'review_conflict', conflicts: [{ id: 'context:agent', fields: ['text'] }] } }
    })
  })
})
