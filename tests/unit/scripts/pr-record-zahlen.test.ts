/**
 * Zahlen im Kopf einer Akte behalten im Skript ihre Schreibweise, und in einem Textfeld lässt es die Datei, wie sie ist
 * (native-pull-requests/37), mit echten Dateien über `claim-pr/pr-record.mjs`. Für die App steht dasselbe in
 * `tests/unit/main/pull-requests/numbers-stay.test.ts`.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { numbers, numbersIn, textFields } from '../shared/numbered-head.testutil'

vi.setConfig({ testTimeout: 60_000 })
const script = join(process.cwd(), '.claude/skills/claim-pr/pr-record.mjs')
const id = 'pr-x-1234567'
let dir = ''
let folder = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-zahlen-'))
  folder = join(dir, '.minimap', 'pull-requests')
  mkdirSync(folder, { recursive: true })
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

const run = (args: string[], input: unknown = '') =>
  spawnSync(process.execPath, [script, ...args, '--dir', dir], {
    encoding: 'utf8',
    input: input === '' ? '' : JSON.stringify(input)
  })
const put = (name: string, text: string) => writeFileSync(join(folder, `${name}.md`), text)
const get = (name = id) => readFileSync(join(folder, `${name}.md`), 'utf8')

const url = 'https://github.com/o/r/pull/7'
const record = (version = 3) => `---
schema_version: ${version}
id: ${id}
title: Titel
stage: design
claim:
  status: open
  since: null
${numbers('  ')}
collaborators: []
blocked_by:
  - ref: "#8"
    reason: wartet
${numbers('    ')}
  - ref: "#9"
    since: 0042
arbeitsstand: null
branch: x
base: main
worktree: null
created_at: "2026-12-01"
github:
  number: 7
  url: ${url}
  state: open
  node_id: n
  labels: []
  assignees: []
  reviews:
    - by: kim
      at: "2026-12-02"
      state: approved
      note: 0042
${numbers('  ')}
eigen:
${numbers('  ')}
---

# Titel

Text
`
const pull = {
  ...{ number: 7, id: 'n', title: 'Neu', headRefName: 'x', baseRefName: 'main', state: 'OPEN', url, body: 'Neu' },
  ...{ labels: [{ name: 'neu' }], assignees: [{ login: 'kim' }], comments: [] },
  latestReviews: [{ author: { login: 'kim' }, state: 'CHANGES_REQUESTED', submittedAt: '2026-12-02' }]
}
const row = { ...pull, html_url: url, state: 'open' }

describe('eine Zahl in einem Feld, das der Schritt nicht setzt', () => {
  it.each([
    ...[
      ['--stage', 'in-review'],
      ['--assignee', 'kim'],
      ['--event', 'released'],
      ['--contributor', 'rae']
    ],
    ...[
      ['--worktree', '/w'],
      ['--block', '#8', '--reason', 'neu'],
      ['--block', '#1']
    ]
  ])('steht Zeichen für Zeichen da wie vorher: --set %s %s', (...args) => {
    put(id, record())
    for (const _ of [1, 2]) expect(run(['--set', '--id', id, ...args.filter(Boolean)])).toMatchObject({ status: 0 })
    expect(numbersIn(get()).sort()).toEqual(numbersIn(record()).sort())
  })

  it.each([
    ['--sync', ['--sync'], pull],
    ['PR ohne Schalter', [], pull],
    ['--triage', ['--triage'], [row]]
  ])('steht Zeichen für Zeichen da wie vorher: %s', (_, args, input) => {
    put(id, record())
    for (const _ of [1, 2]) expect(run(args, input)).toMatchObject({ status: 0 })
    // Diese Zahlen setzt der Abgleich: Er zählt Änderungen, Kommentare und Checks.
    const set = /^(?:additions|deletions|changed_files|commits|comments|passing|failing|pending|skipped) /
    expect(
      numbersIn(get())
        .filter((line) => !set.test(line))
        .sort()
    ).toEqual(numbersIn(record()).sort())
    expect(get()).toContain('    - by: "kim"')
  })

  it('steht Zeichen für Zeichen da wie vorher: --migrate, auch mit Umbenennen', () => {
    const rest = (text: string) => numbersIn(text).filter((line) => !line.startsWith('schema_version'))
    put(id, record(2))
    expect(run(['--migrate'])).toMatchObject({ status: 0 })
    expect(rest(get())).toEqual(rest(record(2)))
    put('fremd', record(2).replaceAll(id, 'pr-y-7654321'))
    expect(run(['--migrate'])).toMatchObject({ status: 0 })
    expect(rest(get('pr-y-7654321')).sort()).toEqual(rest(record(2)).sort())
    const head = `schema_version: 1\nnumber: 0007\ntitle: Alt\nurl: ${url}\nhead: z\nadditions: 0x2A\nclaim:\n  eigen: 1.10`
    put('7-alt', `---\n${head}\neigen: 0042\n---\n\n# Alt\n`)
    expect(run(['--migrate'])).toMatchObject({ status: 0 })
    const name = readdirSync(folder).find((file) => file.startsWith('pr-z-'))!
    const next = get(name.slice(0, -3))
    for (const line of ['  number: 0007', '  additions: 0x2A', '  eigen: 1.10', 'eigen: 0042'])
      expect(next).toContain(`\n${line}\n`)
  })
})

describe('eine Zahl als Feldname', () => {
  it.each(['1.10: "a"\n  0042: "b"', 'b: 1\n  42: a', '"b": 1\n  "42": a', '42: a\n  7: b'])(
    'lässt die Datei, wie sie ist, wo sie den Platz oder die Schreibweise verlöre: %s',
    (lines) => {
      const text = record().replace('eigen:\n', `eigen:\n  ${lines}\n`)
      put(id, text)
      const ran = run(['--set', '--id', id, '--stage', 'in-review'])
      expect(ran.status).toBe(1)
      expect(ran.stderr).toContain(`${id}.md: `)
      expect(get()).toBe(text)
    }
  )
})

describe('eine Zahl in einem bekannten Textfeld', () => {
  const steps: [string[], unknown][] = [
    [['--set', '--id', id, '--stage', 'in-review'], ''],
    [['--sync'], { ...pull, headRefName: '0042' }],
    [[], { ...pull, headRefName: '0042' }],
    [['--triage'], [row]],
    [['--migrate'], '']
  ]
  it.each(['0042', '1.10'].flatMap((number) => textFields(number).map((field) => [number, ...field] as const)))(
    'lässt die Datei bytegleich und nennt sie mit dem Feld: %s in %s',
    (_, field, from, to) => {
      const text = record().replace('claim:\n', 'assignees: []\nclaim:\n').replace(from, to)
      put(id, text)
      for (const [args, input] of steps) {
        const ran = run(args, input)
        expect(ran.status, args.join(' ')).toBe(1)
        expect(ran.stderr).toMatch(new RegExp(`${id}\\.md: Im Feld ${field}[a-z_.]* steht eine Zahl`))
        expect(ran.stderr).not.toContain('TypeError')
        expect([readdirSync(folder), get()]).toEqual([[`${id}.md`], text])
      }
    }
  )

  it('verhindert eine zweite Akte für den Branch, wie er dasteht', () => {
    const text = record()
      .replace('branch: x', 'branch: 0042 # so')
      .replace(/^github:[\s\S]*?(?=^eigen:)/m, 'github: null\n')
    put(id, text)
    const second = { ...pull, number: 8, id: 'm', headRefName: '0042' }
    for (const [args, input] of [
      [['--sync'], second],
      [['--new', '--title', 'Neu', '--branch', '0042'], '']
    ] as const) {
      const ran = run([...args], input)
      expect(ran.status).toBe(1)
      expect(ran.stderr).toContain('für den Branch 0042 entsteht keine zweite Akte')
      expect([readdirSync(folder), get()]).toEqual([[`${id}.md`], text])
    }
  })
})
