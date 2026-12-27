/**
 * Was ein Skript an einer Akte nicht ändert, bleibt Wert für Wert stehen (native-pull-requests/27 und 28): mit echten
 * Dateien über `claim-pr/pr-record.mjs`.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'

vi.setConfig({ testTimeout: 60_000 })
const script = join(process.cwd(), '.claude/skills/claim-pr/pr-record.mjs')
let dir = ''
let folder = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-werte-'))
  folder = join(dir, '.minimap', 'pull-requests')
  mkdirSync(folder, { recursive: true })
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

const run = (args: string[], input: unknown = '') =>
  spawnSync(process.execPath, [script, ...args, '--dir', dir], {
    encoding: 'utf8',
    input: typeof input === 'string' ? input : JSON.stringify(input)
  })
const put = (id: string, text: string) => writeFileSync(join(folder, `${id}.md`), text)
const get = (id: string) => readFileSync(join(folder, `${id}.md`), 'utf8')
const record = (id: string, lines: string, version: string = 'schema_version: 3\n') =>
  `---\n${version}id: ${id}\ntitle: Test\nbranch: ${id}\n${lines}\n---\nText\n`
/** Der Kopf samt letztem Umbruch, wie er in der Datei steht. */
const headIn = (text: string) =>
  parse(/^---\n([\s\S]*?\n)---\n/.exec(text)![1]!, { logLevel: 'error' }) as Record<string, unknown>
const github = (number: number, more = '') =>
  `github: {number: ${number}, url: u${number}, state: open, labels: [], assignees: []${more}}`

describe('Werte einer Akte in den Skripten', () => {
  it.each([
    ['mehrere Umbrüche am Ende des Kopfs', 'eigen: |+\n  a\n\n\n'],
    ['gefaltet mit Umbrüchen am Ende', 'eigen: >+\n  a\n  b\n\n']
  ])('bleiben beim Ändern und Heben: %s', (_, lines) => {
    put('a', record('a', lines))
    put('b', record('b', lines, 'schema_version: 2\n'))
    const before = headIn(get('a'))['eigen']
    expect(run(['--set', '--id', 'a', '--stage', 'design']).status).toBe(0)
    expect(run(['--migrate']).status).toBe(0)
    expect(headIn(get('a'))['eigen']).toBe(before)
    expect(headIn(get('b'))).toMatchObject({ schema_version: 3, eigen: before })
  })

  // Dieselben Werte wie in `tests/unit/main/pull-requests/kept-values.test.ts`, dazu, was nur die Skripte ausrechnen.
  it.each([
    [
      'github mit unbekannten und leeren Werten',
      'github: {number: 7, url: u, state: abandoned, head_sha: , author: ""}'
    ],
    [
      'Zuweisungen oben und in github',
      'assignees: [kim]\ngithub: {number: 7, url: u, state: open, assignees: [kim, rae]}'
    ],
    ['Mitarbeitende doppelt und leer', 'collaborators: [kim, kim, "", null]'],
    ['Mitarbeitende als Text', 'collaborators: kim'],
    ['Zuweisungen doppelt und leer', 'assignees: [kim, kim, ""]\nclaim: {status: claimed, since: x}'],
    ['ein doppelter Blocker', 'blocked_by: [{ref: a, reason: 1}, {ref: b}, {ref: a, kind: neu}]'],
    ['Blocker ohne Verweis', 'blocked_by: [{grund: x}, frei, null, {ref: null}, {ref: a}]'],
    ['minus null', 'eigen: [-0, -0.0]'],
    ['Wörter, die YAML 1.1 anders liest', 'eigen: {yes: no, on: "off", y: 1}'],
    ['leere Texte oben', 'base: ""\narbeitsstand: ""\nworktree: ""\nlocal_merged_at: ""\ncreated_at: ""\nstage: ""']
  ])('bleiben bei --set: %s', (_, lines) => {
    put('a', record('a', lines))
    const { updated_at: _set, ...before } = headIn(get('a'))
    const ran = run(['--set', '--id', 'a', '--worktree', 'neu'])
    expect(ran.stderr).toBe('')
    const after = headIn(get('a'))
    for (const [key, value] of Object.entries({ ...before, worktree: 'neu' })) expect(after[key]).toEqual(value)
  })
})

describe('eine Akte, die sich nicht ohne Verlust schreiben lässt', () => {
  const big = 'eigen: 12345678901234567890'
  const pull = (number: number, id: string) => ({
    ...{ number, id: `PR_${number}`, title: 'Neu', headRefName: id, url: `u${number}`, state: 'OPEN' },
    body: `<!-- minimap-pr: ${id} -->`
  })
  const row = (number: number) => ({
    ...{ number, html_url: `u${number}`, state: 'open', labels: [{ name: 'neu' }], assignees: [] }
  })
  it.each([
    ['--triage', ['--triage'], [row(7), row(8)], 3],
    ['--migrate', ['--migrate'], '', 2],
    ['--sync', ['--sync'], [pull(7, 'a'), pull(8, 'b')], 3]
  ] as const)('hält die übrigen nicht auf: %s', (_, args, input, version) => {
    const [first, second] = [
      record('a', `${github(7)}\n${big}`, `schema_version: ${version}\n`),
      record('b', github(8), `schema_version: ${version}\n`)
    ]
    put('a', first)
    put('b', second)
    const ran = run([...args], input)
    expect(ran.status).toBe(1)
    expect(ran.stderr).toContain('a.md: Der Kopf lässt sich nicht ohne Verlust neu schreiben')
    expect(get('a')).toBe(first)
    expect(get('b')).not.toBe(second)
    expect(ran.stdout.trim()).toBe(join(folder, 'b.md'))
    expect(readdirSync(folder).sort()).toEqual(['a.md', 'b.md'])
  })
  it.each([
    ['ein Fehler im YAML', record('a', `${github(7)}\n}\neigen: x`)],
    ['ein doppelter Schlüssel', record('a', `${github(7)}\neigen: x\neigen: x`)],
    ['ohne Fassung', record('a', github(7), '')],
    ['Fassung als Text', record('a', github(7), 'schema_version: "2"\n')]
  ])('bleibt mit Datei und Grund stehen, die übrigen laufen: %s', (_, text) => {
    const files = () => [get('a'), ...readdirSync(folder).sort()]
    for (const [args, input, status] of [
      [['--triage'], [row(7), row(8)], 1],
      [['--sync'], [pull(7, 'a'), pull(8, 'b')], 1],
      [['--migrate'], '', 1]
    ] as const) {
      put('a', text)
      const other = record('b', github(8), `schema_version: ${args[0] === '--migrate' ? 2 : 3}\n`)
      put('b', other)
      const ran = run([...args], input)
      expect(ran.stderr).toMatch(/a\.md: \S/)
      expect(ran.status).toBe(status)
      expect(files()).toEqual([text, 'a.md', 'b.md'])
      expect(get('b')).not.toBe(other)
    }
  })
})

describe('der Exit-Code von --migrate', () => {
  const old = record('b', github(8), 'schema_version: 2\n')
  it.each([
    ['ein Fehler im YAML', 'a', record('a', '}\neigen: x'), 1],
    ['ein Name wie eine Akte, aber ohne Kopf', 'pr-a', 'Text\n', 1],
    ['kein UTF-8', 'pr-a', Buffer.from([0xff, 0xfe, 0x00]), 1],
    ['Fassung 0', 'a', record('a', '', 'schema_version: 0\n'), 1],
    ['eine neuere Fassung als Text', 'a', record('a', '', 'schema_version: "9"\n'), 1],
    ['Fassung 4 mit unlesbarem Kopf', 'a', record('a', '}', 'schema_version: 4\n'), 1],
    ['Fassung 4', 'a', record('a', '', 'schema_version: 4\n'), 0],
    ['eine noch neuere Fassung', 'a', record('a', '', 'schema_version: 5\n'), 0],
    ['eine README', 'README', '# Akten\n', 0],
    ['eine README mit Kopf', 'README', '---\ntitle: Akten\n---\n', 0]
  ])('ist bei einer Datei, die es nicht liest (%s)', (_, id, text, status) => {
    writeFileSync(join(folder, `${id}.md`), text)
    put('b', old)
    const ran = run(['--migrate'])
    expect(ran.status).toBe(status)
    expect(ran.stderr).toMatch(new RegExp(`${id}\\.md: \\S.*, übersprungen`))
    expect(readFileSync(join(folder, `${id}.md`))).toEqual(Buffer.from(text))
    expect(headIn(get('b'))['schema_version']).toBe(3)
  })
})
