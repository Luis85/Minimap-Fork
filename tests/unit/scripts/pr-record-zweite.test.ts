/**
 * Neben einer beschädigten Akte entsteht für denselben Branch keine zweite, auch nicht mit `--new` (E295,
 * native-pull-requests/29): `claim-pr/pr-record.mjs` als Prozess mit echten Dateien, dazu, was es aus einem Kopf mit
 * Fehlern noch liest.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { identityIn, mentionsBranch } from '../../../scripts/lib/record-folder.mjs'
import { RECORD_SCRIPT, contents, recordFolder } from './pr-record-eingriff.testutil'

vi.setConfig({ testTimeout: 60_000 })
let dir = ''
let folder = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-zweite-'))
  folder = recordFolder(dir)
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

const run = (args: readonly string[], input: unknown = '') =>
  spawnSync(process.execPath, [RECORD_SCRIPT, ...args, '--dir', dir], {
    encoding: 'utf8',
    input: typeof input === 'string' ? input : JSON.stringify(input)
  })
const put = (name: string, text: string | Buffer) => writeFileSync(join(folder, name), text)
const fresh = (branch: string) => run(['--new', '--title', 'Neu', '--branch', branch])
const pull = (number: number, branch: string, body = '') => ({
  ...{ number, id: `PR_${number}`, title: 'Neu', headRefName: branch, url: `u${number}`, state: 'OPEN', body }
})
const record = (lines: string, version = 'schema_version: 3') =>
  `---\n${version}\nid: pr-alt\ntitle: Alt\n${lines}\n---\n\n# Alt\n\nText.\n`
const github = (number: number) => `github: {number: ${number}, url: u${number}, state: open, labels: []}`
const conflict = (one: string, other: string) => `<<<<<<< HEAD\n${one}\n=======\n${other}\n>>>>>>> main`

/**
 * Beschädigte Akten, neben denen für `zweig` keine zweite entsteht. Steht vor ihm ein offenes Zeichen, gilt er als nicht
 * lesbar (AS1), und die Akte sperrt ihn, weil er darin vorkommt; sonst ist er lesbar.
 */
const readable: [name: string, text: string | Buffer][] = [
  ['doppelter Schlüssel', record('branch: zweig\neigen: 1\neigen: 2')],
  ['doppelter Branch mit demselben Wert', record('branch: zweig\nbranch: "zweig"')],
  ['offene Klammer', record('eigen: {a: 1\nbranch: zweig')],
  ['einzelne Klammer', record("}\n'branch' : 'zweig' # so")],
  ['offenes Anführungszeichen', record('stage: "offen\nbranch: zweig')],
  ['Konfliktmarken an anderer Stelle', record(`${conflict('stage: a', 'stage: b')}\nbranch: zweig`)],
  ['Konflikt mit demselben Branch', record(conflict('branch: zweig\nstage: a', 'branch: zweig\nstage: b'))],
  ['Kopf ohne Ende', record('branch: zweig').replace('\n---\n\n', '\n\n')],
  ['CRLF und BOM', `\uFEFF${record('branch: zweig\n}').replaceAll('\n', '\r\n')}`],
  ['kein UTF-8', Buffer.from(record('branch: zweig\nort: Köln'), 'latin1')],
  ['ohne Fassung', record('branch: zweig', 'eigen: 1')],
  ['Fassung 1', record('head: zweig\nbranch: anders\n}', 'schema_version: 1')],
  ['eine zu große Zahl', record('branch: zweig\neigen: 12345678901234567890')]
]

describe('neben einer beschädigten Akte mit lesbarem Branch', () => {
  it.each(readable)('entsteht für ihn keine zweite: %s', (_, text) => {
    const linked = (value: string | Buffer) =>
      Buffer.from(value.toString('latin1').replace(/title: Alt/, `title: Alt\n${github(5)}`), 'latin1')
    for (const stored of [Buffer.from(text), linked(Buffer.from(text))]) {
      put('pr-alt.md', stored)
      const before = contents(folder)
      for (const ran of [fresh('zweig'), run([], pull(7, 'zweig')), run(['--sync'], [pull(7, 'zweig')])]) {
        expect(ran.stderr).toContain(`${join(folder, 'pr-alt.md')}: `)
        expect(ran.stderr).toContain('erst reparieren')
        expect(ran.stderr).not.toContain('    at ')
        expect(ran).toMatchObject({ status: 1, stdout: '' })
        expect(contents(folder)).toEqual(before)
      }
    }
  })

  it('entsteht für jeden anderen eine, ohne Hinweis', () => {
    put('pr-alt.md', record('branch: zweig\n}\nnotiz: anders'))
    expect(fresh('anders')).toMatchObject({ status: 0, stderr: '' })
    expect(Object.keys(contents(folder))).toHaveLength(2)
  })
})

/** Beschädigte Akten, die ihren Branch nicht eindeutig nennen. */
const unclear: [name: string, text: string][] = [
  ['zwei Werte in Konfliktmarken', record(conflict('branch: zweig', 'branch: "neu"'))],
  ['ein Konflikt um das Ende des Kopfs', `---\nid: a\n${conflict('branch: zweig\n---', 'branch: neu\n---')}\n\n# T\n`],
  ['zwei Werte ohne Marken', record('branch: zweig\nbranch: neu')],
  ['kein Text', record('branch: [zweig, neu]\n}')],
  ['nur im Text darunter', record('}').replace('Text.', 'Von `zweig` nach neu.')],
  ['ganz ohne Kopf', 'zweig\nneu\n']
]

describe('neben einer beschädigten Akte, deren Branch sich nicht lesen lässt', () => {
  it.each(unclear)('legt --new keinen an, der darin steht, sonst mit Hinweis: %s', (_, text) => {
    put('pr-alt.md', text)
    for (const branch of ['zweig', 'neu']) {
      const ran = fresh(branch)
      expect(ran.stderr).toMatch(/pr-alt\.md: .*erst reparieren/)
      expect(ran.status).toBe(1)
      expect(contents(folder)).toEqual({ 'pr-alt.md': text })
    }
    const other = fresh('zweig-2')
    expect(other.stderr).toContain(`${join(folder, 'pr-alt.md')}: `)
    expect(other.stderr).toContain('ihr Branch ist nicht lesbar')
    expect(other.status).toBe(0)
    expect(Object.keys(contents(folder))).toHaveLength(2)
  })

  it.each([
    ['im Kopf', record(`${github(7)}\n}`)],
    ['als Abschnitt', record('github:\n  url: u7\n  number: 7\n}')],
    ['als eine von zweien', record(`github:\n${conflict('  number: 6', '  number: 7')}`)],
    ['in Fassung 1', record('number: 7\n}', 'schema_version: 1')],
    ['in einem lesbaren Kopf', record(github(7), 'schema_version: "3"')]
  ])('legt --new keine an, wenn ihre Nummer schon zu dem Branch gehört: %s', (_, text) => {
    put('pr-alt.md', text)
    put('pr-heil.md', record(`branch: zweig\n${github(7)}`).replaceAll('pr-alt', 'pr-heil'))
    const ran = fresh('zweig')
    expect(ran.stderr).toMatch(/pr-alt\.md: .*#7.*erst reparieren/)
    expect(ran.status).toBe(1)
    expect(fresh('anders').status).toBe(0)
  })

  it('hält eine README --new nicht auf', () => {
    put('README.md', '# Akten\n\nEtwa für `zweig`.\n')
    expect(fresh('zweig')).toMatchObject({ status: 0, stderr: '' })
  })
})

it('eine heile Akte einer neueren Fassung gilt nicht als beschädigt: Gekoppelt sperrt sie ihren Branch nicht', () => {
  put('pr-alt.md', record(`branch: zweig\n${github(5)}`, 'schema_version: 4'))
  expect(fresh('zweig')).toMatchObject({ status: 0, stderr: '' })
})

describe('ein Branch mit Zeichen, die Git erlaubt', () => {
  const special = ['fix(csv)', 'a&b', '100%', 'a=b', 'feat!x', 'x$y']
  const expectRefused = (branch: string) => {
    const before = contents(folder)
    for (const ran of [fresh(branch), run(['--sync'], [pull(7, branch)])]) {
      expect(ran.stderr).toContain('erst reparieren')
      expect(ran.status).toBe(1)
      expect(contents(folder)).toEqual(before)
    }
  }

  it.each(special)('sperrt nur sich selbst, wenn er sicher dasteht: %s', (branch) => {
    const texts = [
      record(`branch: "${branch}"\neigen: 1\neigen: 2`),
      record(`branch: '${branch}'\n}`),
      record(`branch: ${branch}\neigen: 12345678901234567890`)
    ]
    for (const [at, text] of texts.entries()) {
      put('pr-alt.md', text)
      expectRefused(branch)
      expect(run(['--sync'], [pull(8, `fremd/${at}`)])).toMatchObject({ status: 0 })
    }
  })

  it('sperrt den Abgleich weiter ganz, wenn er ohne Anführungszeichen in einem kaputten Kopf steht (E296)', () => {
    put('pr-alt.md', record('branch: fix(csv)\n}'))
    expectRefused('fix(csv)')
    expect(run(['--sync'], [pull(8, 'fremd/eins')]).stderr).toContain('ihr Branch ist nicht lesbar')
    expect(contents(folder)).toHaveProperty(['pr-alt.md'])
    expect(Object.keys(contents(folder))).toHaveLength(1)
  })
})

it.each(['# Stand vom Montag', '\n# Stand vom Montag'])(
  'ein Kommentar in einem Kopf ohne Ende verdeckt den abgebrochenen Namen nicht: %j',
  (comment) => {
    const text = `---\nschema_version: 3\nid: pr-alt\ntitle: Csv\n${comment}\nbranch: feature/cs`
    put('pr-alt.md', text)
    const ran = fresh('feature/csv')
    expect(ran.stderr).toContain('beginnt wie der Rest „feature/cs“ darin')
    expect(ran.status).toBe(1)
    expect(contents(folder)).toEqual({ 'pr-alt.md': text })
    expect(fresh('anders').status).toBe(0)
  }
)

describe('identityIn', () => {
  it.each([
    ['branch: zweig,', undefined],
    ['{\nbranch: zweig}', undefined],
    ['branch: zweig, id: x', undefined],
    ['branch: 12', '12'],
    ['branch: 0012', '0012'],
    ['branch:', undefined],
    ['branch: "offen', undefined],
    ['branch: *a', undefined],
    ['branch: |\n  zweig\n  zwei', undefined],
    ['branch: zweig\n  base: main', undefined],
    ['eigen:\n  branch: zweig', undefined],
    ['# branch: zweig', undefined],
    ['branch: >-\n  feature/a.b', 'feature/a.b'],
    ['branch: !!str zweig', 'zweig'],
    ['branch:   zweig   ', 'zweig'],
    ['branch: "zweig,"', 'zweig,'],
    ['head: zweig', undefined]
  ])('liest aus %j den Branch %j', (lines, branch) => {
    expect(identityIn(record(`${lines}\n]`)).branch).toBe(branch)
  })
})

describe('mentionsBranch', () => {
  it.each([
    'zweig',
    '"zweig"',
    "'zweig'",
    '`zweig`',
    'von zweig.',
    '[zweig,neu]',
    'branch=zweig',
    'main..zweig',
    'origin/zweig',
    'refs/heads/zweig',
    'https://github.com/o/r/tree/zweig/',
    '"zw\\u0065ig"',
    'zweig-2 und zweig'
  ])('findet den ganzen Namen in %s', (text) => expect(mentionsBranch(text, 'zweig')).toBe(true))
  it.each([
    'zweig-2',
    'neuer-zweig',
    'zweige',
    'zweig/a',
    'feature/zweig',
    'zweig.2',
    'v1.zweig',
    'zweig_',
    'Zweig',
    ''
  ])('trifft keinen anderen in %s', (text) => expect(mentionsBranch(text, 'zweig')).toBe(false))
  it('vergleicht Umlaute in beiden Schreibweisen und nimmt Sonderzeichen wörtlich', () => {
    expect(mentionsBranch('für-ko\u0308ln', 'für-köln')).toBe(true)
    expect(mentionsBranch('a+b', 'a+b')).toBe(true)
    expect(mentionsBranch('aab', 'a+b')).toBe(false)
  })
})

const flowRecord = (fields: string, version = 3, id = 'pr-alt') =>
  `---\n{schema_version: ${version}, id: ${id}, title: Alt, title: Neu, ${fields}} # branch: fremd\n---\n\n# Alt\n`

describe('geschlossener Flow-Kopf mit doppeltem Schlüssel (E295/E296)', () => {
  it.each([
    ['"feat\\U00000075re/csv"', 'feature/csv'],
    ['"\\U00000030042"', '0042']
  ])('sperrt im Flow-Kopf auch den als Escape geschriebenen Branch %s', (source, branch) => {
    const text = flowRecord(`branch: ${source}`)
    put('pr-alt.md', text)
    const result = fresh(branch)
    expect(result).toMatchObject({ status: 1, stdout: '' })
    expect(result.stderr).toMatch(/pr-alt\.md: .*erst reparieren/)
    expect(contents(folder)).toEqual({ 'pr-alt.md': text })
  })

  it.each([
    [3, 'branch', '0042'],
    [3, 'branch', '1.10'],
    [3, 'branch', '1234e5'],
    [1, 'head', '0042']
  ] as const)('sperrt in Fassung %i nur den in %s genannten Branch %s', (version, field, branch) => {
    const text = flowRecord(`${field}: ${branch}, base: main, extra: {branch: fremd, head: fremd}`, version)
    put('pr-alt.md', text)
    for (const own of [fresh(branch), run(['--sync'], [pull(7, branch)])]) {
      expect(own).toMatchObject({ status: 1, stdout: '' })
      expect(own.stderr).toMatch(/pr-alt\.md: .*erst reparieren/)
      expect(contents(folder)).toEqual({ 'pr-alt.md': text })
    }
    const other = fresh('fremd')
    const synced = run(['--sync'], [pull(8, 'abgleich')])
    const stored = contents(folder)
    expect(stored['pr-alt.md']).toBe(text)
    expect({ other, synced }).toMatchObject({
      other: { status: 0, stderr: '' },
      synced: { status: 0, stderr: expect.stringMatching(/pr-alt\.md: .*übersprungen/) }
    })
    expect(Object.keys(stored)).toHaveLength(3)
  })

  it.each([
    ['Zahl mit !!int', 'branch: !!int 0042', ['0042']],
    ['zwei verschiedene Branches', 'branch: 0042, branch: 1234e5', ['0042', '1234e5']]
  ] as const)('lässt den Abgleich bei mehrdeutiger Akte gesperrt: %s', (_, fields, names) => {
    const text = flowRecord(fields)
    put('pr-alt.md', text)
    for (const branch of names) {
      const denied = fresh(branch)
      expect(denied).toMatchObject({ status: 1, stdout: '' })
      expect(denied.stderr).toMatch(/pr-alt\.md: .*erst reparieren/)
    }
    const synced = run(['--sync'], [pull(8, 'abgleich')])
    expect(synced).toMatchObject({ status: 1, stdout: '' })
    expect(synced.stderr).toContain('ihr Branch ist nicht lesbar')
    expect(contents(folder)).toEqual({ 'pr-alt.md': text })
    const other = fresh('unbeteiligt')
    expect(other.status).toBe(0)
    expect(other.stderr).toContain('ihr Branch ist nicht lesbar')
    expect(contents(folder)['pr-alt.md']).toBe(text)
  })

  it('sperrt Änderungen auch über die ID im Kopf und die GitHub-Nummer', () => {
    const text = flowRecord('branch: 0042, github: {number: 7}, extra: {id: falsch, github: {number: 88}}', 3, '1.10')
    put('pr-alt.md', text)
    const byId = run(['--set', '--id', '1.10', '--stage', 'in-review'])
    const byNumber = run(['--sync'], [pull(7, 'umbenannt')])
    expect(contents(folder)).toEqual({ 'pr-alt.md': text })
    const unrelated = run(['--sync'], [pull(88, 'abgleich')])
    expect(contents(folder)['pr-alt.md']).toBe(text)
    const refused = {
      status: 1,
      stdout: '',
      stderr: expect.stringMatching(/pr-alt\.md: .*der Aufruf meint diese Akte, erst reparieren/)
    }
    expect({ byId, byNumber, unrelated }).toMatchObject({
      byId: refused,
      byNumber: refused,
      unrelated: { status: 0, stderr: expect.stringMatching(/pr-alt\.md: .*übersprungen/) }
    })
  })
})

const yamlRecord = (head: string) => `---\n${head}\n---\n\n# Alt\n`
const escapedBranch = String.raw`"feat\U00000075re/csv"`
const duplicateMap = `{schema_version: 3, id: pr-alt, title: Alt, title: Neu, branch: ${escapedBranch}, base: main, extra: {branch: fremd}}`
const duplicateBlock = [
  'schema_version: 3',
  'id: pr-alt',
  'title: Alt',
  String.raw`"br\x61nch": ` + escapedBranch,
  'base: main',
  'extra: {branch: fremd}',
  'title: Neu'
].join('\n')

it.each([
  ['Tag !!map', `!!map ${duplicateMap}`],
  ['maskierter Blockschlüssel', duplicateBlock],
  ['Kommentar nach ...', `${duplicateMap}\n...\n# branch: fremd`]
])('sperrt bei anders geschriebenem YAML-Kopf nur die eigene Akte bei %s', (_, head) => {
  const text = yamlRecord(head)
  put('pr-alt.md', text)
  const own = fresh('feature/csv')
  expect.soft(own).toMatchObject({ status: 1, stdout: '' })
  expect.soft(own.stderr).toMatch(/pr-alt\.md: .*erst reparieren/)
  expect.soft(contents(folder)).toEqual({ 'pr-alt.md': text })
  const other = fresh('fremd')
  const synced = run(['--sync'], [pull(8, 'abgleich')])
  const stored = contents(folder)
  expect.soft(stored['pr-alt.md']).toBe(text)
  expect.soft({ other, synced }).toMatchObject({
    other: { status: 0, stderr: '' },
    synced: { status: 0, stderr: expect.stringMatching(/pr-alt\.md: .*übersprungen/) }
  })
  expect(Object.keys(stored)).toHaveLength(3)
})

it.each([
  ['achtstelliger Escape', escapedBranch],
  ['Backslash-Zeilenfortsetzung', '"feat\\\n  ure/csv"']
])('sperrt einen ganzen Branch trotz kaputtem Syntaxrest bei %s (E295)', (_, source) => {
  const text = yamlRecord(
    `{schema_version: 3, id: pr-alt, title: Alt, title: Neu, branch: ${source}, base: main, rest: [}`
  )
  put('pr-alt.md', text)
  expect(identityIn(text).branch).toBeUndefined()
  const result = fresh('feature/csv')
  expect.soft(result).toMatchObject({ status: 1, stdout: '' })
  expect.soft(result.stderr).toMatch(/pr-alt\.md: .*erst reparieren/)
  expect(contents(folder)).toEqual({ 'pr-alt.md': text })
})

it.each([
  ['--new', 'einfacher Titel'],
  ['--new', 'doppelter Titel'],
  ['--sync', 'einfacher Titel'],
  ['--sync', 'doppelter Titel']
])('verhindert mit %s eine zweite Akte vor dem Folgedokument (%s)', (action, title) => {
  const branch = 'feature/csv'
  const extra = title === 'doppelter Titel' ? ', title: Neu' : ''
  const first = `{schema_version: 3, id: pr-alt, title: Alt, stage: design, base: main, branch: ${branch}, local_merged_at: 1234e5${extra}}`
  const text = yamlRecord(`${first}\n...\n--- # second\nid: foreign\nbranch: other\ngithub:\n  number: 87`)
  put('pr-alt.md', text)
  const result = action === '--new' ? fresh(branch) : run(['--sync'], [pull(7, branch)])
  expect.soft(result).toMatchObject({ status: 1, stdout: '' })
  expect.soft(result.stderr).toMatch(/pr-alt\.md: .*erst reparieren/)
  expect.soft(contents(folder)).toEqual({ 'pr-alt.md': text })
  // Die Suche im gesamten Text bei --new macht aus einem fremden Namen noch keine sichere Zuordnung.
  const identity = identityIn(text)
  expect.soft(identity.branch).not.toBe('other')
  expect.soft(identity.ids).not.toContain('foreign')
  expect(identity.numbers).not.toContain(87)
})

it.each([
  ['zwei Apostrophe', "a\\U00000062''c", "ab''c"],
  ['geschütztes Leerzeichen', 'a\\_b', 'a\u00a0b'],
  ['nächste Zeile', 'a\\Nb', 'a\u0085b'],
  ['Zeilentrenner', 'a\\Lb', 'a\u2028b'],
  ['Absatztrenner', 'a\\Pb', 'a\u2029b']
])('erkennt bei --new den maskierten Branch vor dem Syntaxfehler (%s)', (_, source, branch) => {
  const text = yamlRecord(
    `{schema_version: 3, id: pr-alt, title: Alt, branch: "${source}", base: main, title: Neu, rest: [}`
  )
  put('pr-alt.md', text)
  const result = fresh(branch)
  expect.soft(result).toMatchObject({ status: 1, stdout: '' })
  expect.soft(result.stderr).toContain('pr-alt.md:')
  expect.soft(result.stderr).toContain('erst reparieren')
  expect(contents(folder)).toEqual({ 'pr-alt.md': text })
})
