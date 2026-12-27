import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { persist, scan } from '@src/main/pull-requests/files'
import { newRecord } from '@src/main/pull-requests/records'
import { absolutePath } from '@src/shared/brands'
import type { PrPlatform } from '@src/shared/pr-platform'
import type { PullRequest } from '@src/shared/pull-requests'
import { fakeGit } from '@tests/fakes/git'

let folder = ''
beforeEach(async () => {
  folder = await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-akten-')))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

// Eine einzelne Klammer beendet den Kopf für `yaml`; was dahinter steht, ginge beim Speichern verloren.
it.each(['notiz: > %5', 'notiz: | %TAG !i! x'])(
  'überschreibt keine Akte, deren Kopf sie nicht ganz versteht (KIT-26): %s',
  async (line) => {
    const root = absolutePath(folder)
    const path = join(folder, '.minimap', 'pull-requests', 'csv.md')
    const text = `---\nschema_version: 3\nid: csv\ntitle: Test\n}\n${line}\neigen: bleibt\n---\nText\n`
    await mkdir(join(path, '..'), { recursive: true })
    await writeFile(path, text)
    const { records } = await scan(environmentFiles, root, fakeGit())
    for (const source of records.values())
      await persist(environmentFiles, root, { ...source.item, stage: 'design' }, source)
    expect(await readFile(path, 'utf8')).toBe(text)
  }
)

/**
 * Legt die Akte mit diesen Zeilen im Kopf an und ändert ihre Stufe wie die App, auf Wunsch noch mehr; liefert Ergebnis und
 * Text danach.
 */
async function changeStage(lines: string, change: Partial<PullRequest> = {}, version = 3) {
  const root = absolutePath(folder)
  const path = join(folder, '.minimap', 'pull-requests', 'csv.md')
  const text = `---\nschema_version: ${version}\nid: csv\ntitle: Test\n${lines}\n---\nText\n`
  await mkdir(join(path, '..'), { recursive: true })
  await writeFile(path, text)
  const { records, invalid } = await scan(environmentFiles, root, fakeGit())
  const source = records.get('csv')
  if (!source) throw new Error('Akte nicht gelesen')
  const result = await persist(environmentFiles, root, { ...source.item, stage: 'design', ...change }, source)
  return { text, invalid, damage: source.item.damage, result, after: await readFile(path, 'utf8') }
}

describe('Akte mit fehlerhaftem Kopf (KIT-27)', () => {
  it.each([
    ['eine einzelne Klammer', '}\nnotiz: x\neigen: bleibt'],
    ['ein zweites Dokument', '--- \nnotiz: x\neigen: bleibt'],
    ['ein Ende des Dokuments', '...\nnotiz: x\neigen: bleibt'],
    ['Text hinter einem Wert', 'notiz: "x" y\neigen: bleibt'],
    ['Marken eines Konflikts', '<<<<<<< HEAD\nnotiz: x\n=======\nnotiz: y\n>>>>>>> main\neigen: bleibt'],
    ['ein offenes Anführungszeichen', 'notiz: "x\neigen: bleibt'],
    ['ein Wert mit zweitem Doppelpunkt', 'notiz: x: y\neigen: bleibt'],
    ['eine verrutschte Zeile', 'notiz:\n    a: x\n  b: y\neigen: bleibt'],
    ['Text, den der Leser ohne Fehler übergeht', '? notiz\n- x\neigen: bleibt'],
    ['ein doppelter Schlüssel mit zwei Werten', 'notiz: x\nnotiz: y\neigen: bleibt'],
    ['ein doppelter Schlüssel, Zahl und Text', '1: a\n"1": b'],
    ['zwei leere Schlüssel', ': a\n: b'],
    ['ein leerer Schlüssel und null', '"": a\nnull: a'],
    ['zwei Platzhalter als Schlüssel', '{x}: 1\n{x}: 2'],
    ['ein doppelter Schlüssel in einem Abschnitt', 'eigen:\n  a: 1\n  a: 2'],
    ['ein doppelter Schlüssel tief in einer Liste', 'eigen: [[{a: {b: 1, b: 2}}]]'],
    ['ein doppelter Abschnitt', 'eigen: {a: 1}\neigen: {a: 1, b: 2}'],
    ['ein doppeltes Feld der App', 'base: main\nbase: next'],
    ['__proto__', '__proto__: {a: 1}'],
    ['constructor', 'constructor: x'],
    ['prototype', 'prototype: x'],
    ['constructor in einem Blocker', 'blocked_by: [{ref: a, constructor: x}]'],
    ['eine zu große Zahl', 'eigen: 12345678901234567890'],
    ['eine zu genaue Zahl', 'eigen: [0.12345678901234567890123]'],
    ['eine Zahl über jedem Maß', 'eigen: 1e400'],
    ['eine zu große hexadezimale Zahl', 'eigen: 0xFFFFFFFFFFFFFFFF'],
    ['eine Zahl als Schlüssel, die anders hieße', '1.10: x'],
    ['ein unbekanntes Tag', 'eigen: !geheim x'],
    ['ein doppelter Schlüssel mit demselben Wert', 'notiz: x\nnotiz: x\neigen: bleibt'],
    ['ein doppelter Abschnitt mit denselben Werten', 'eigen: {a: [1], b: }\neigen: {b: null, a: [1.0]}'],
    ['Zahl und Text als Schlüssel mit demselben Wert', '1: a\n"1": a'],
    ['eine Klammer am Ende', 'notiz: x\neigen: bleibt\n}'],
    ['eine offene Liste', 'notiz: [x, y\neigen: bleibt'],
    ['ein reserviertes Zeichen', 'notiz: @kim\neigen: bleibt'],
    ['ein Kommentar ohne Leerzeichen in einer Liste', 'issues: [#12, #13]\neigen: bleibt'],
    ['ein Kommentar ohne Leerzeichen in einem Abschnitt', 'eigen: {a: 1, #b: 2}'],
    ['ein Kommentar ohne Leerzeichen nach einem Wert', 'notiz: "x"#wichtig'],
    ['ein Kommentar ohne Leerzeichen nach einer Liste', 'notiz: [a, b]#wichtig'],
    ['ein leeres zweites Dokument', 'notiz: x\neigen: bleibt\n--- '],
    ['ein zweites Dokument nur aus einem Alias', '--- *a'],
    ['ein zweites Dokument nur aus einem Tag', '--- !a'],
    ['ein zweites Dokument nur aus einem Anker', '--- &a'],
    ['ein Alias, den der Leser ohne Fehler übergeht', '? eigen\n- *weg'],
    ['ein Tag, den der Leser ohne Fehler übergeht', '? eigen\n- !weg'],
    ['ein Anker, den der Leser ohne Fehler übergeht', '? eigen\n- &weg'],
    ['eine leere Liste, die der Leser ohne Fehler übergeht', 'notiz:\n  ? eigen\n  - []'],
    ['Zuweisungen neben denen von GitHub', 'assignees: [Kim]\ngithub: {number: 7, url: u, state: open}']
  ])('zeigt sie, überschreibt sie aber nicht: %s', async (_, lines) => {
    const { text, invalid, damage, result, after } = await changeStage(lines)
    expect(damage).toMatchObject({ file: '.minimap/pull-requests/csv.md' })
    expect(after).toBe(text)
    expect(result).toEqual({ reason: 'damaged' })
    expect(invalid).toBe(0)
  })

  it.each([
    ['ein Fehler', 'notiz: x\n}', { kind: 'syntax', line: 6 }],
    ['der erste von mehreren', 'a: 1\na: 1\n}\n--- ', { kind: 'duplicate-key', line: 6 }],
    ['ein doppelter Schlüssel tief darin', 'a:\n  - b: 1\n    b: 1', { kind: 'duplicate-key', line: 7 }],
    ['ein zweites Dokument', 'a: 1\n---  # x', { kind: 'second-document', line: 6 }],
    ['ein Tag', 'a: 1\nb: !x 1', { kind: 'not-kept', line: 6 }],
    ['etwas ohne Meldung des Lesers', '? a\n- b', { kind: 'not-kept' }]
  ])('nennt Art und Zeile: %s', async (_, lines, expected) => {
    expect((await changeStage(lines)).damage).toEqual({ ...expected, file: '.minimap/pull-requests/csv.md' })
  })

  it('nennt den Ordner, wenn die Akte in einer anderen Arbeitskopie liegt', async () => {
    const [root, other] = [absolutePath(join(folder, 'haupt')), absolutePath(join(folder, 'neben'))]
    await mkdir(root)
    await mkdir(join(other, '.minimap', 'pull-requests'), { recursive: true })
    const text = '---\nschema_version: 3\nid: csv\ntitle: Test\nbranch: b\n}\n---\nText\n'
    await writeFile(join(other, '.minimap', 'pull-requests', 'csv.md'), text)
    const git = fakeGit()
    git.nativeFolders.list = async () => ({
      value: [root, other].map((path) => ({ path, key: path, busy: false }))
    })
    git.workflow.listWorktrees = async () => ({
      value: `worktree ${root}\nbranch refs/heads/main\n\nworktree ${other}\nbranch refs/heads/b\n\n`
    })
    const { records } = await scan(environmentFiles, root, git)
    expect(records.get('csv')?.item.damage).toMatchObject({ kind: 'syntax', line: 6, folder: other })
  })

  // Ohne Fehler geht nichts verloren; diese Akten bleiben speicherbar.
  it.each([
    ['Zahlen, die genau bleiben', 'eigen: [1.10, 1e3, 0x1F, 0.1, .inf]', 'eigen:\n  - 1.1\n  - 1000\n  - 31\n'],
    ['ein Kommentar', 'notiz: x # so\neigen: bleibt', 'notiz: x # so\neigen: bleibt\n'],
    ['ein Schlüssel mit ? und :', '? notiz\n: - x\n? eigen', 'notiz:\n  - x\neigen: null\n'],
    ['constructor in einem eigenen Abschnitt', 'eigen:\n  constructor: x', 'eigen:\n  constructor: x\n']
  ])('speichert sie, wenn der Kopf keinen Fehler hat: %s', async (_, lines, kept) => {
    const { damage, result, after } = await changeStage(lines)
    expect(damage).toBeUndefined()
    expect(result).toMatchObject({ value: { stage: 'design' } })
    expect(after).toContain(`\n${kept}`)
    expect(after).toContain('\nstage: design\n')
  })
})

describe('fremde Angaben in den Blöcken der Plattformen (KIT-27)', () => {
  const block = (more: string) =>
    `azure_devops:\n  repository: o/p/r\n  number: 12\n  state: open\n  draft: false\n  head_sha: null\n${more}`
  const azure: PrPlatform = {
    kind: 'azure-devops',
    repository: 'o/p/r',
    number: 13,
    url: '',
    draft: false,
    head: '',
    labels: [],
    author: ''
  }

  it('behält ein fremdes Feld in azure_devops, auch wenn ein anderer PR gekoppelt ist', async () => {
    const own = await changeStage(block('  eigen: bleibt'), {}, 4)
    expect(own.after).toContain('\n  eigen: bleibt\n')
    const other = await changeStage(block('  eigen: bleibt'), { platform: azure }, 4)
    expect(other.after).toMatch(/\n {2}number: 13\n[^]*\n {2}eigen: bleibt\n/)
  })
  it.each([
    ['ein doppelter Schlüssel in azure_devops', block('  eigen: 1\n  eigen: 2'), 4],
    ['constructor in azure_devops', block('  constructor: x'), 4],
    ['zwei Blöcke azure_devops', `azure_devops: null\n${block('')}`, 4],
    ['ein doppelter Schlüssel in github', 'github: {number: 7, url: u, state: open, eigen: 1, eigen: 2}', 3],
    ['constructor in github', 'github: {number: 7, url: u, state: open, constructor: x}', 3]
  ])('überschreibt die Akte nicht: %s', async (_, lines, version) => {
    const { text, result, after } = await changeStage(lines, {}, version)
    expect(after).toBe(text)
    expect(result).toEqual({ reason: 'damaged' })
  })
  it('behält fremde Felder beim Koppeln und Lösen über die Fassungen 2, 3 und 4', async () => {
    const paired = await changeStage('owner: Kim\neigen: bleibt', { platform: azure }, 2)
    expect(paired.after).toMatch(/^---\nschema_version: 4\n[^]*\neigen: bleibt\n/)
    const loose = await changeStage(block('eigen: bleibt'), { platform: null }, 4)
    expect(loose.after).toMatch(/^---\nschema_version: 3\n[^]*\neigen: bleibt\n/)
    const hub = await changeStage('eigen: bleibt', { platform: { ...azure, kind: 'github', url: 'u' } })
    expect(hub.after).toMatch(/^---\nschema_version: 3\n[^]*\neigen: bleibt\n/)
  })
  it('behält bei GitHub fremde Felder und eine Adresse, die Minimap nicht kennt', async () => {
    const url = 'https://github.firma.example/x/y/pull/7'
    const { after } = await changeStage(`github: {number: 7, url: "${url}", state: open, eigen: bleibt}`)
    expect(after).toContain(`\n  url: ${url}\n`)
    expect(after).toContain('\n  eigen: bleibt\n')
  })
  it('behält beide Einträge eines doppelten Blockers und die Zeit des lokalen Merges', async () => {
    const lines = 'blocked_by: [{ref: a, reason: eins}, {ref: a, reason: zwei, eigen: 1}]'
    const { after } = await changeStage(`${lines}\nlocal_merged_at: 2026-01-02`)
    expect(after).toMatch(/reason: eins\n[^]*reason: zwei\n {4}eigen: 1\n/)
    expect(after).toContain('\nlocal_merged_at: 2026-01-02\n')
  })
  it('liest eine neuere Fassung nicht und rührt sie nicht an', async () => {
    const root = absolutePath(folder)
    const path = join(folder, '.minimap', 'pull-requests', 'csv.md')
    const text = '---\nschema_version: 5\nid: csv\ntitle: Test\nneu: x\n---\nText\n'
    await mkdir(join(path, '..'), { recursive: true })
    await writeFile(path, text)
    expect(await scan(environmentFiles, root, fakeGit())).toMatchObject({ records: new Map(), invalid: 1 })
    const draft = { title: 'Neu', description: '', branch: 'b', base: 'main', contextId: 'c', tickets: [] }
    expect(await persist(environmentFiles, root, newRecord('csv', draft))).toEqual({ reason: 'stale' })
    expect(await readFile(path, 'utf8')).toBe(text)
  })
})

/** Mehrere Worktrees mit je einer eigenen Fassung derselben Akte; die Reihenfolge ist die des Lesens. */
async function copies(...branches: string[]) {
  const paths = branches.map((branch) => absolutePath(join(folder, branch)))
  for (const [at, path] of paths.entries()) {
    const records = join(path, '.minimap', 'pull-requests')
    await mkdir(records, { recursive: true })
    await writeFile(
      join(records, 'umbau.md'),
      `---\nschema_version: 3\nid: umbau\ntitle: Stand ${branches[at]}\nbranch: eigen\n---\nText\n`
    )
  }
  const git = fakeGit()
  git.nativeFolders.list = async () => ({ value: paths.map((path) => ({ key: path, path, busy: false })) })
  git.workflow.listWorktrees = async () => ({
    value: paths.map((path, at) => `worktree ${path}\nHEAD a\nbranch refs/heads/${branches[at]}\n\n`).join('')
  })
  return scan(environmentFiles, absolutePath(folder), git)
}

// So lag die Akte zu #369 vor (remote-control/264): Vier Kopien werden zugleich gelesen, die des Branches erst danach.
it.each([
  ['zuletzt', ['a', 'b', 'c', 'd', 'eigen']],
  ['zuerst', ['eigen', 'a', 'b', 'c', 'd']]
])('nimmt die Akte aus dem Worktree ihres Branches, auch wenn andere Kopien abweichen: %s', async (_when, order) => {
  const { records, conflicts } = await copies(...order)
  expect(records.get('umbau')?.item.title).toBe('Stand eigen')
  expect([...conflicts]).toEqual([])
})

it('nennt es Konflikt, wenn nur fremde Kopien da sind und sie voneinander abweichen', async () => {
  expect([...(await copies('a', 'b')).conflicts]).toEqual(['umbau'])
})
