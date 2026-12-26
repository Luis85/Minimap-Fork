/**
 * Der Rumpf einer Akte im Skript (native-pull-requests/36): Eigener Text und der Spiegel bleiben, und dieselbe
 * Beschreibung vermehrt sich nicht. Mit echten Dateien über `claim-pr/pr-record.mjs`; dieselben Fälle für die App stehen
 * in `tests/unit/main/pull-requests/body-stays.test.ts`.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bodyOf, countOf, describing, headings, ownSections } from '../shared/record-headings.testutil'

vi.setConfig({ testTimeout: 60_000 })
const script = join(process.cwd(), '.claude/skills/claim-pr/pr-record.mjs')
const id = 'pr-x-1234567'
let dir = ''
let folder = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-rumpf-'))
  folder = join(dir, '.minimap', 'pull-requests')
  mkdirSync(folder, { recursive: true })
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

function run(args: string[], input: unknown = '') {
  const ran = spawnSync(process.execPath, [script, ...args, '--dir', dir], {
    encoding: 'utf8',
    input: input === '' ? '' : JSON.stringify(input)
  })
  expect(ran.stderr).toBe('')
}
const put = (name: string, text: string) => writeFileSync(join(folder, `${name}.md`), text)
const get = (name = id) => readFileSync(join(folder, `${name}.md`), 'utf8')

const mirror = `## Kommentare auf GitHub\n\n- 2026-12-21 · kim · hallo\n\nEigener Text\n\n\n  eingerückt`
const local = 'github: null'
const linked =
  'github: {number: 7, url: "https://github.com/o/r/pull/7", state: open, node_id: n, labels: [], assignees: []}'
const record = (rest: string, block = local, name = id, version = 3) =>
  `---\nschema_version: ${version}\nid: ${name}\ntitle: Titel\nstage: design\nbranch: x\nbase: main\n${block}\n---\n\n` +
  `# Titel\n\n\`${name}\` · noch nicht auf GitHub · Stufe: design\n\nText\n\n${rest}\n`
const pull = (body: string, comments: unknown[] = []) => ({
  ...{ number: 7, id: 'n', title: 'Titel', headRefName: 'x', baseRefName: 'main', state: 'OPEN' },
  ...{ url: 'https://github.com/o/r/pull/7', labels: [], assignees: [], body, comments }
})

describe('der Abschnitt „Kommentare auf GitHub“', () => {
  const flags = [
    ['--stage', 'in-review'],
    ['--assignee', 'kim'],
    ['--event', 'released'],
    ['--contributor', 'rae'],
    ['--worktree', '/w'],
    ['--block', '#9', '--reason', 'wartet'],
    ['--unblock', 'all']
  ]
  const blocks = [
    ['lokal', local],
    ['verknüpft', linked]
  ] as const
  it.each(blocks.flatMap(([kind, block]) => flags.map((args) => ({ kind, block, args }))))(
    'bleibt mit eigenem Text bei --set $args, $kind',
    ({ block, args }) => {
      put(id, record(`## Kommentare\n\n- meins\n\n${mirror}`, block))
      run(['--set', '--id', id, ...args])
      run(['--set', '--id', id, ...args])
      expect(get()).toContain(`\n\nText\n\n## Kommentare\n\n- meins\n\n${mirror}\n`)
      run(['--sync'], pull('Text', [{ author: { login: 'uwe' }, body: 'neu', createdAt: '2026-12-22' }]))
      expect(countOf(get(), '## Kommentare auf GitHub')).toBe(1)
      expect(countOf(get(), '- meins')).toBe(1)
    }
  )

  it('steht auch mitten im Rumpf danach an seinem Platz', () => {
    put(id, record(`${mirror}\n\n## Übergaben\n\n- meins`))
    const before = bodyOf(get())
    run(['--set', '--id', id, '--worktree', '/w'])
    expect(bodyOf(get())).toBe(before)
  })

  it.each([
    [2, `owner: kim\n${linked}`],
    [3, linked]
  ])('bleibt bei --migrate, wenn die Akte unter fremdem Namen liegt: Fassung %i', (version, block) => {
    put('fremd', record(`${mirror}\n\n## Übergaben\n\n- meins`, block, id, version))
    run(['--migrate'])
    expect(readdirSync(folder)).toEqual([`${id}.md`])
    expect(get()).toContain(`\n\nText\n\n${mirror}\n\n## Übergaben\n\n- meins\n`)
  })

  it('bleibt bei --migrate mit Umbenennen aus Fassung 1', () => {
    const head = 'schema_version: 1\nnumber: 7\ntitle: Alt\nurl: u7\nhead: x\nbase: main\nnode_id: n'
    put('7-alt', `---\n${head}\n---\n\n# Alt\n\nText\n\n${mirror}\n`)
    run(['--migrate'])
    const [name] = readdirSync(folder)
    expect(name).toMatch(/^pr-x-/)
    expect(readFileSync(join(folder, name!), 'utf8')).toContain(`\n\nText\n\n${mirror}\n`)
    run(['--sync'], { ...pull('Text'), url: 'u7' })
    expect(readdirSync(folder)).toEqual([name])
    expect(readFileSync(join(folder, name!), 'utf8')).not.toContain('## Kommentare auf GitHub')
  })
})

describe.each([
  ['--sync', ['--sync']],
  ['PR ohne Schalter', []]
])('eine Beschreibung mit einer Überschrift der Akte: %s', (_, args) => {
  it.each(headings.flatMap((heading) => ['\n', '\r\n'].map((eol) => ({ heading, eol }))))(
    'vermehrt sich nicht, und geändert steht nur die neue da: $heading, $eol',
    ({ heading, eol }) => {
      put(id, record(ownSections, linked))
      const send = (word: string) => run(args, pull(describing(heading, word).replaceAll('\n', eol)))
      send('alt')
      const first = bodyOf(get())
      expect(first).toContain(describing(heading, 'alt'))
      send('alt')
      send('alt')
      expect(bodyOf(get())).toBe(first)
      run(['--set', '--id', id, '--worktree', '/w'])
      expect(bodyOf(get())).toBe(first)
      send('neu')
      expect(bodyOf(get())).toContain(describing(heading, 'neu'))
      expect(get()).not.toContain('alt ')
      expect(get()).toContain(ownSections)
      expect(countOf(get(), '- meins')).toBe(3)
      run(args, pull('Kurz'))
      expect(bodyOf(get()).split('\n\n').slice(2).join('\n\n')).toBe(`Kurz\n\n${ownSections}\n`)
    }
  )
})

it('behält eigene Zeilen, die jemand unter die Überschrift aus der Beschreibung schreibt', () => {
  put(id, record('## Übergaben\n\n- meins 2', linked))
  const send = (word: string) => run(['--sync'], pull(describing('## Kommentare', word)))
  send('alt')
  put(id, get().replace('alt darunter\n', 'alt darunter\n- meins 1\n'))
  const edited = bodyOf(get())
  send('alt')
  expect(bodyOf(get())).toBe(edited)
  send('neu')
  expect(get()).toContain(describing('## Kommentare', 'neu'))
  expect(get()).not.toContain('alt ')
  for (const line of ['- meins 1', '- meins 2']) expect(countOf(get(), line)).toBe(1)
})

it('hängt die Mitarbeit an ihren eigenen Abschnitt, nicht an einen mit ähnlichem Namen oder aus der Beschreibung', () => {
  put(id, record('## Mitarbeit am Projekt\n\n- meins', linked))
  run(['--contributor', 'rae'], pull('Text\n\n## Mitarbeit\n\nvon dort'))
  const lines = get().split('\n')
  const line = lines.findIndex((one) => one.includes('· rae'))
  expect(line).toBeGreaterThan(lines.findIndex((one) => one.includes('Ende der Beschreibung')))
  expect(lines[line - 1]).toBe('## Mitarbeit')
})

it('nimmt die Zeile mit der ID nie in die Beschreibung auf, wie auch immer die ID heißt', () => {
  put('umbau', record('## Kommentare', local, 'umbau'))
  run(['--set', '--id', 'umbau', '--stage', 'design'])
  run(['--set', '--id', 'umbau', '--stage', 'design'])
  expect(countOf(get('umbau'), '`umbau` · ')).toBe(1)
})
