/** Prüft E307 beim echten Abgleich, bei einer Migration und an Schreibgrenzen. */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { parse } from 'yaml'

const script = join(process.cwd(), '.claude/skills/claim-pr/pr-record.mjs')
const url = 'https://github.com/o/r/pull/7'
const base = 'schema_version: 3\nid: pr-x\ntitle: Titel\nbranch: x'
let dir: string
let folder: string
const path = () => join(folder, 'pr-x.md')
const text = (yaml: string) => `---\n${yaml}\n---\n\n# Titel\n`
const run = (args: string[], input?: unknown) =>
  spawnSync(process.execPath, [script, ...args, '--dir', dir], { input: JSON.stringify(input), encoding: 'utf8' })
const set = ['--set', '--id', 'pr-x', '--stage', 'design']
const saved = () => readFileSync(path(), 'utf8')
const read = () => parse(saved().split('---')[1]!)

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-pr-kopfgrenze-'))
  folder = join(dir, '.minimap', 'pull-requests')
  mkdirSync(folder, { recursive: true })
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

it.each([1, 3])('behält beim Abgleich für Fassung %i Angaben zu derselben Review', (version) => {
  const fields = `number: 7\nurl: ${url}\nstate: open\nreviews:\n  - by: 0042\n    at: 0009\n    note: 0012\n    extra: 1.10`
  const yaml =
    version === 1
      ? `schema_version: 1\ntitle: Titel\nhead: x\n${fields}`
      : `${base}\ngithub:\n  ${fields.replaceAll('\n', '\n  ')}`
  writeFileSync(path(), text(yaml) + (version === 1 ? '\n<!-- minimap-pr: pr-x -->\n' : ''))
  const remote = {
    number: 7,
    id: 'n',
    title: 'Neu',
    headRefName: 'x',
    baseRefName: 'main',
    state: 'OPEN',
    url,
    body: '<!-- minimap-pr: pr-x -->',
    latestReviews: [{ author: { login: '0042' }, submittedAt: '0009', state: 'APPROVED' }]
  }
  expect(run(['--sync'], remote).status).toBe(0)
  expect(read().github.reviews).toMatchObject([{ by: '0042', at: '0009', note: 12, extra: 1.1 }])
  expect(saved()).toContain('note: 0012')
  expect(saved()).toContain('extra: 1.10')
})

it('hebt den Zeitpunkt eines Merges als Text in den GitHub-Block', () => {
  writeFileSync(
    path(),
    text(`schema_version: 1\nnumber: 7\ntitle: Titel\nhead: x\nurl: ${url}\nstate: merged\nmerged_at: 0042`) +
      '\n<!-- minimap-pr: pr-x -->\n'
  )
  expect(run(['--migrate']).status).toBe(0)
  const [name] = readdirSync(folder)
  expect(parse(readFileSync(join(folder, name!), 'utf8').split('---')[1]!).github.merged_at).toBe('0042')
})

it('erhält eine Zahlenliste in worktree und sperrt eine nicht darstellbare Zahl darin', () => {
  writeFileSync(path(), text(`${base}\nworktree: [0042]`))
  expect(run(set).status).toBe(0)
  expect(read().worktree).toEqual([42])
  expect(saved()).toContain('- 0042')
  const source = text(`${base}\nworktree: [0042, 12345678901234567890]`)
  writeFileSync(path(), source)
  expect(run(set).status).toBe(1)
  expect(saved()).toBe(source)
})

it.each([
  ['eigen:\n  ? [0042, 1.10]\n  : a', 'eigen'],
  ['"0042": abc\n"1.10": def\nbase: main', '0042']
])('lässt die Datei bei einem nicht erhaltbaren Schlüssel bytegleich', (yaml, field) => {
  const source = text(`${base}\n${yaml}`)
  writeFileSync(path(), source)
  const result = run(set)
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('pr-x.md:')
  expect(result.stderr).toContain(field)
  expect(saved()).toBe(source)
})

it('hält den Platz und die Anführungszeichen eines numerischen Namens fest', () => {
  const yaml = `${base}\neigen:\n  '0042': 1.10\n  '1.10': 0x2A`
  writeFileSync(path(), text(yaml))
  expect(run(set).status).toBe(0)
  expect(saved()).toContain("\neigen:\n  '0042': 1.10\n  '1.10': 0x2A\n")
})

it('nennt die beschädigte Akte beim Anlegen für einen Ziffernbranch aus einer Flow-Map', () => {
  const source = text('{schema_version: 3, id: pr-x, title: Titel, branch: !!float 1.10}')
  writeFileSync(path(), source)
  const result = run(['--new', '--branch', '1.10', '--title', 'Neu'])
  expect(result.status).toBe(1)
  expect(result.stderr).toMatch(/pr-x\.md: Im Feld branch steht eine Zahl/)
  expect(readdirSync(folder)).toEqual(['pr-x.md'])
  expect(saved()).toBe(source)
})

it.each(['42', '0042', '1.10', '12345678901234567890', '0x2A', '.inf', '-0'])(
  'behält den Schlüssel !!str %s bei zwei Stufenwechseln als Text',
  (name) => {
    writeFileSync(path(), text(`${base}\neigen:\n  !!str ${name}: 0012 # Zahl\n  daneben: 0042`))
    for (const stage of ['design', 'in-review']) {
      const result = run(['--set', '--id', 'pr-x', '--stage', stage])
      expect(result.status, result.stderr).toBe(0)
      const yaml = saved().split('---')[1]!
      const fields = parse(yaml, { mapAsMap: true }).get('eigen')
      expect([...fields]).toEqual([
        [name, 12],
        ['daneben', 42]
      ])
      expect(yaml).toContain(': 0012 # Zahl')
    }
  }
)

it.each([1, 2, 3])('behält beim Ändern des Blockergrundes den Zahlenschlüssel vor ref aus Fassung %i', (version) => {
  const block = 'blocked_by:\n  - "1.10": 0012 # zuerst\n    ref: 0042\n    reason: bisher'
  const start =
    version === 1
      ? `schema_version: 1\ntitle: Titel\nhead: x\nnumber: 7\nurl: ${url}\nstate: open`
      : base.replace('schema_version: 3', `schema_version: ${version}`)
  writeFileSync(path(), text(`${start}\n${block}`) + (version === 1 ? '\n<!-- minimap-pr: pr-x -->\n' : ''))
  if (version < 3) expect(run(['--migrate']).status).toBe(0)
  const result = run(['--set', '--id', 'pr-x', '--block', '0042', '--reason', 'neu'])
  expect(result.status, result.stderr).toBe(0)
  expect(saved()).toContain('  - "1.10": 0012 # zuerst\n    ref: "0042"\n    reason: "neu"')
  expect(read().blocked_by).toMatchObject([{ ref: '0042', reason: 'neu', '1.10': 12 }])
})

it('behandelt eine ausdrücklich gesetzte Ganzzahl im Branch nicht als Zifferntext', () => {
  const source = text(base.replace('branch: x', 'branch: !!int 0042'))
  writeFileSync(path(), source)
  const result = run(set)
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('pr-x.md: Im Feld branch steht eine Zahl')
  expect(saved()).toBe(source)
})

it.each([
  ['geteilt', '"00\\\n    42"', '0042'],
  ['maskiert', `"${'\\x39'.repeat(300)}"`, '9'.repeat(300)]
])('schreibt den expliziten Zahlenschlüssel (%s) wieder lesbar', (_, key, name) => {
  writeFileSync(path(), text(`${base}\neigen:\n  ? ${key}\n  : 0012 # Zeile\n  daneben: 1.10 # Rest`))
  for (const stage of ['design', 'in-review']) {
    const result = run(['--set', '--id', 'pr-x', '--stage', stage])
    expect(result.status, result.stderr).toBe(0)
    const yaml = saved().split('---')[1]!
    const fields = parse(yaml, { mapAsMap: true }).get('eigen')
    expect([...fields]).toEqual([
      [name, 12],
      ['daneben', 1.1]
    ])
    expect(yaml).toContain(': 0012 # Zeile\n  daneben: 1.10 # Rest')
  }
})

it.each([
  ['gleich', '"1.10"', '"1.10"', '42'],
  ['anderer Schlüsseltyp', '42', '"42"', '42'],
  ['anderer Wert', '"1.10"', '"1.10"', '43']
])('ordnet bei doppeltem Blocker den Grund und die Kommentare zu (%s)', (_, first, second, value) => {
  const fields = '\n    ref: 0012\n    kind: other\n    reason: alt\n    since: null\n    by: 0005\n    at: .inf'
  const blockers = `  - ${first}: 0042 # erster${fields}\n  - ${second}: ${value} # zweiter${fields}`
  writeFileSync(path(), text(`${base}\nblocked_by:\n  - ref: vorne # vorn\n${blockers}\n  - ref: hinten # hinten`))
  const result = run(['--set', '--id', 'pr-x', '--block', '0012', '--reason', 'neu'])
  expect(result.status, result.stderr).toBe(0)
  const yaml = saved().split('---')[1]!
  const old = fields.replace('0012', '"0012"').replace('other', '"other"').replace('alt', '"alt"')
  const changed = old.replace('"alt"', '"neu"')
  expect(yaml).toContain(
    `  - ref: "vorne" # vorn\n  - ${second}: ${value} # zweiter${old}\n  - ref: "hinten" # hinten\n  - ${first}: 0042 # erster${changed}`
  )
  expect(read().blocked_by.map((item: { ref: string }) => item.ref)).toEqual(['vorne', '0012', 'hinten', '0012'])
})

it.each(['!!int 0042', '!!int "0042"', '!!int "\\x30042"'])(
  'behandelt bei doppeltem Titel %s nur als möglichen Branchnamen',
  (branch) => {
    const source = text(`${base.replace('branch: x', `branch: ${branch}`)}\ntitle: Zweiter`)
    writeFileSync(path(), source)
    const fresh = (name: string) => run(['--new', '--branch', name, '--title', 'Neu'])
    const blocked = fresh('0042')
    expect(blocked.status).toBe(1)
    expect(blocked.stderr).toContain('für den Branch 0042 entsteht keine zweite Akte')
    const synced = run(['--sync'], { number: 7, id: 'n', title: 'Neu', headRefName: 'anders', state: 'OPEN', url })
    expect(synced.status).toBe(1)
    expect(synced.stderr).toContain('ihr Branch ist nicht lesbar')
    expect(readdirSync(folder)).toEqual(['pr-x.md'])
    expect(fresh('42').status).toBe(0)
    expect(saved()).toBe(source)
  }
)
