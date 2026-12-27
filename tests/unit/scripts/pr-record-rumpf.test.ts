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
import { parseRecord } from '@src/shared/pull-request-record'
import { parseRecordFile } from '../../../scripts/lib/pr-record.mjs'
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
  expect(ran.status).toBe(0)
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
  ...{ url: 'https://github.com/o/r/pull/7', labels: [], assignees: [], isDraft: false, author: { login: 'ann' } },
  body,
  comments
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
    expect(readFileSync(join(folder, name!), 'utf8')).toContain(mirror)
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
      expect(parseRecord(get())?.item.description).toBe(describing(heading, 'alt'))
      expect(parseRecordFile(get())?.description).toBe(describing(heading, 'alt'))
      expect(parseRecord(get())?.sections).toBe(ownSections)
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

it('behält beim Stufenwechsel eine eigene Überschrift und den Spiegel auch ohne Zeile mit der ID', () => {
  put(id, record(mirror).replace(/# Titel\n\n`.*\n/, '# Eigenes Thema\n'))
  run(['--set', '--id', id, '--stage', 'design'])
  expect(bodyOf(get())).toMatch(/^\n# Eigenes Thema\n/)
  expect(get()).toContain(mirror)
  expect(get()).not.toContain('# Titel')
})

it.each(['# Eigen', 'Einleitung\n\n# Eigen', 'Einleitung\n\n# Titel', '# Titel', ''])(
  'beachtet beim Umbenennen, Setzen, Abgleich und Sortieren die erste Überschrift „%s“',
  (first) => {
    put('fremd', record(mirror, linked).replace('# Titel', first).replaceAll('\n', '\r\n'))
    const check = (title: string) => {
      const expected = (first || '# Titel').replace('# Titel', '# ' + title)
      expect(bodyOf(get())).toContain(`\n${expected}\n`)
      expect(bodyOf(get()).match(/^# .*/gm)).toHaveLength(1)
      expect(countOf(get(), 'Eigener Text')).toBe(1)
      expect(countOf(get(), '`' + id + '` · ')).toBe(1)
    }
    run(['--migrate'])
    check('Titel')
    run(['--set', '--id', id, '--stage', 'design'])
    check('Titel')
    run(['--sync'], pull('Text'))
    check('Titel')
    const pr = { ...pull('Geändert'), title: 'Neuer Titel' }
    run([], pr)
    check(pr.title)
    run(['--sync'], pr)
    check(pr.title)
    run(['--triage'], { ...pr, state: 'open', html_url: pr.url, labels: [{ name: 'stage:design' }] })
    check(pr.title)
  }
)

it('schützt eigene Zeilen vor, zwischen und nach den Kommentaren bei jedem Abgleich', () => {
  const comment = (body: string) => ({ author: { login: 'kim' }, body, createdAt: '2026-12-22' })
  const sync = (texts: string[]) => run(['--sync'], pull('Text', texts.map(comment)))
  const earlier = ['Hallo Kim', 'Bis morgen']
  const notes = ['Hier beginnt es', '  Mittendrin', '- 2026-12-23 · ich · Meine eigene Notiz']
  put(id, record(ownSections, linked))
  sync(earlier)
  const edited = get()
    .replace('## Kommentare auf GitHub\n', `## Kommentare auf GitHub\n${notes[0]}\n`)
    .replace('Hallo Kim\n', `Hallo Kim\n${notes[1]}\n`)
  put(id, edited + '\n' + notes[2] + '\n\n## Danach\n\nNoch etwas\n')
  for (const current of [earlier, [...earlier, 'Dazu'], ['Hallo alle', 'Bis morgen'], [], ['Neu']]) {
    sync(current)
    const once = bodyOf(get())
    expect(countOf(once, '## Kommentare auf GitHub')).toBe(1)
    for (const note of [...notes, ownSections, '## Danach\n\nNoch etwas']) expect(countOf(once, note)).toBe(1)
    for (const word of [...earlier, 'Dazu', 'Hallo alle', 'Neu']) {
      expect(countOf(once, word)).toBe(current.includes(word) ? 1 : 0)
    }
    sync(current)
    expect(bodyOf(get())).toBe(once)
  }
})

it('erkennt im alten Spiegel den GitHub-Link und lässt zweifelhafte Zeilen unberührt', () => {
  const link = 'https://github.com/o/r/pull/7#issuecomment-123'
  const note = '- 2026-12-23 · kim · Kein Link'
  put(id, record(`## Kommentare auf GitHub\n\n- 2026-12-22 · kim · Veraltet ([Link](${link}))\n${note}`, linked))
  run(['--sync'], pull('Text'))
  expect(get()).not.toContain('Veraltet')
  expect(get()).toContain(note)
})

it('benennt beim Migrieren auch einen fremden Namen mit der ID am Ende um', () => {
  const prior = record(mirror, local, '0042')
    .replace('id: 0042', 'id: "0042"')
    .replace('# Titel', '# Eigene Überschrift')
  put('fremd-0042', prior)
  run(['--migrate'])
  expect(readdirSync(folder)).toEqual(['0042.md'])
  expect(bodyOf(get('0042'))).toBe(bodyOf(prior))
})
