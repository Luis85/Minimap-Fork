/**
 * Was `claim-pr/pr-record.mjs` mit einer Akte tut, deren Werte es nicht erwartet (native-pull-requests/27): Es schreibt
 * sie ohne Verlust oder nennt Datei und Grund, und die übrigen Pull Requests eines Aufrufs laufen weiter.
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
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-einzeln-'))
  folder = join(dir, '.minimap', 'pull-requests')
  mkdirSync(folder, { recursive: true })
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

const run = (args: readonly string[], input: unknown = '') =>
  spawnSync(process.execPath, [script, ...args, '--dir', dir], {
    encoding: 'utf8',
    input: typeof input === 'string' ? input : JSON.stringify(input)
  })
const put = (id: string, text: string) => writeFileSync(join(folder, `${id}.md`), text)
const get = (id: string) => readFileSync(join(folder, `${id}.md`), 'utf8')
const record = (id: string, lines: string, version = 3) =>
  `---\nschema_version: ${version}\nid: ${id}\ntitle: Test\nbranch: ${id}\n${lines}\n---\nText\n`
const headIn = (text: string) => parse(/^---\n([\s\S]*?\n)---\n/.exec(text)![1]!) as Record<string, unknown>
const github = (number: number, more = '') =>
  `github: {number: ${number}, url: u${number}, state: open, labels: [], assignees: []${more}}`
const pull = (number: number, id: string) => ({
  ...{ number, id: `PR_${number}`, title: 'Neu', headRefName: id, url: `u${number}`, state: 'OPEN' },
  latestReviews: [{ author: { login: 'kim' }, state: 'APPROVED', submittedAt: 'x' }],
  body: `<!-- minimap-pr: ${id} -->`
})
const row = (number: number) => ({
  ...{ number, html_url: `u${number}`, state: 'open', labels: [{ name: 'neu' }], assignees: [{ login: 'rae' }] }
})
const lists = { sync: [pull(7, 'a'), pull(8, 'b')], triage: [row(7), row(8)] }

describe('eine Akte mit unerwarteten Werten', () => {
  it.each([
    ['reviews als Text', 'sync', github(7, ', reviews: keine'), {}],
    ['reviews mit null', 'sync', github(7, ', reviews: [null]'), {}],
    ['checks als Text', 'sync', github(7, ', checks: rot'), {}],
    ['Zuweisungen oben als Text', 'sync', `assignees: kim\n${github(7)}`, { assignees: 'kim' }],
    ['Zuweisungen in github als Text', 'sync', 'github: {number: 7, assignees: kim}', {}],
    ['Zuweisungen oben als Text', 'triage', `assignees: kim\n${github(7)}`, { assignees: 'kim' }],
    ['Blocker als Text', 'triage', `blocked_by: wartet\n${github(7)}`, { blocked_by: 'wartet' }]
  ] as const)('schreibt sie weiter: %s bei --%s', (_, mode, lines, kept) => {
    // Fassung 2 hebt das Skript dabei; was es dort nicht braucht, sperrt nicht.
    put('a', record('a', lines, lines.includes('assignees: kim}') ? 2 : 3))
    put('b', record('b', github(8)))
    const ran = run([`--${mode}`], lists[mode])
    expect(ran.stderr).toBe('')
    expect(ran.status).toBe(0)
    const after = headIn(get('a'))
    expect(after).toMatchObject(kept)
    if (mode === 'sync')
      expect(after['github']).toMatchObject({
        reviews: [{ by: 'kim', state: 'approved', at: 'x' }],
        checks: { passing: 0, failing: 0, pending: 0, skipped: 0, failing_names: [] }
      })
    expect(Object.keys((after['github'] as { checks?: object }).checks ?? {})).not.toContain('0')
  })

  it.each([
    ['Blocker als Text', 'sync', 3, `blocked_by: wartet\n${github(7)}`, 'blocked_by ist keine Liste'],
    [
      'pending als Text',
      'sync',
      3,
      `claim: {pending_assignees: kim}\n${github(7)}`,
      'pending_assignees ist keine Liste'
    ],
    ['pending als Text', 'triage', 3, `claim: {pending_assignees: kim}\n${github(7)}`, 'pending_assignees ist keine'],
    [
      'pending mit Zahl',
      'triage',
      3,
      `claim: {pending_assignees: [5]}\n${github(7)}`,
      'Im Feld claim.pending_assignees steht eine Zahl'
    ],
    ['pending mit Abschnitt', 'triage', 3, `claim: {pending_assignees: [{a: b}]}\n${github(7)}`, 'passt nicht'],
    ['github als Text', 'sync', 3, 'github: offen', 'github ist kein Abschnitt'],
    ['Zuweisungen in github als Text', 'migrate', 2, 'owner: kim\ngithub: {number: 7, assignees: kim}', 'keine Liste'],
    ['github als Text', 'migrate', 2, 'github: offen', 'github ist kein Abschnitt']
  ] as const)('lässt sie sonst stehen, und die übrigen laufen: %s bei --%s', (_, mode, version, lines, reason) => {
    const [first, second] = [record('a', lines, version), record('b', github(8), version)]
    put('a', first)
    put('b', second)
    const ran = run([`--${mode}`], mode === 'migrate' ? '' : lists[mode])
    expect(ran.stderr).toContain(`${join(folder, 'a.md')}: `)
    expect(ran.stderr).toContain(reason)
    expect(ran.stderr).not.toContain('    at ')
    expect(ran.status).toBe(1)
    expect(get('a')).toBe(first)
    expect(get('b')).not.toBe(second)
    expect(readdirSync(folder).sort()).toEqual(['a.md', 'b.md'])
  })

  it('hält neue Akten nicht auf, auch in Fassung 1 nicht', () => {
    const old = '---\nschema_version: 1\nnumber: 7\ntitle: T\nhead: a\nlabels: neu\n---\nText\n'
    put('7-t', old)
    const ran = run(['--sync'], [{ ...pull(7, 'a'), body: '' }, pull(8, 'b')])
    expect(ran.status).toBe(1)
    expect(ran.stderr).toContain('7-t.md: ')
    expect(get('7-t')).toBe(old)
    expect(readdirSync(folder)).toHaveLength(2)
  })

  it('übergeht einen Ordner, der wie eine Akte heißt, und nennt ihn', () => {
    mkdirSync(join(folder, 'alt.md'))
    put('b', record('b', github(8)))
    const ran = run(['--sync'], [pull(8, 'b')])
    expect(ran.status).toBe(0)
    expect(ran.stderr).toContain('alt.md: Die Datei lässt sich nicht lesen')
  })
})

describe('ein fremder Schlüssel, den YAML nur in anderer Form schreibt', () => {
  const long = `? ${'k'.repeat(1100)}\n: x`
  it.each([
    ['set', ['--set', '--id', 'a', '--stage', 'design'], '', 3],
    ['sync', ['--sync'], lists.sync, 3],
    ['triage', ['--triage'], lists.triage, 3],
    ['migrate', ['--migrate'], '', 2]
  ] as const)('lässt die Akte stehen, statt sie unlesbar zu schreiben: --%s', (mode, args, input, version) => {
    const text = record('a', `${github(7)}\n${long}`, version)
    put('a', text)
    if (mode !== 'set') put('b', record('b', github(8), version))
    const ran = run(args, input)
    expect(ran.status).toBe(1)
    expect(ran.stderr).toContain('a.md: Das Ergebnis ließe sich nicht wieder lesen')
    expect(get('a')).toBe(text)
    if (mode !== 'set') expect(ran.stdout.trim()).toBe(join(folder, 'b.md'))
  })
})

describe('ein Anspruch, der kein Abschnitt ist', () => {
  const first = (claim: string) =>
    `---\nschema_version: 1\nnumber: 7\ntitle: T\nhead: a\nlabels: []\nassignees: []\n${claim}\n---\nText\n`
  it.each([
    ['set', ['--set', '--id', 'a', '--stage', 'design'], '', record('a', 'claim: offen')],
    ['set mit Liste', ['--set', '--id', 'a', '--assignee', 'kim'], '', record('a', 'claim: [offen]')],
    ['set mit Ja/Nein', ['--set', '--id', 'a', '--stage', 'design'], '', record('a', 'claim: false')],
    ['sync', ['--sync'], [pull(7, 'a')], record('a', `claim: offen\n${github(7)}`)],
    ['triage', ['--triage'], [row(7)], record('a', `claim: offen\n${github(7)}`)],
    ['migrate aus Fassung 2', ['--migrate'], '', record('a', `owner: kim\nclaim: offen\n${github(7)}`, 2)],
    ['migrate aus Fassung 1', ['--migrate'], '', first('claim: offen')]
  ])('bleibt stehen, statt in Zeichen zu zerfallen: --%s', (_, args, input, text) => {
    put('a', text)
    const ran = run(args, input)
    expect(get('a')).toBe(text)
    expect(ran.status).toBe(1)
    expect(ran.stderr).toContain('a.md: ')
    expect(ran.stderr).toContain('claim ist kein Abschnitt mit Feldern')
  })
  it.each(['claim:', 'claim: ""', 'claim: []', 'claim: {}'])('sperrt nicht, wenn er leer ist: %s', (claim) => {
    put('a', record('a', claim))
    expect(run(['--set', '--id', 'a', '--stage', 'design']).status).toBe(0)
    expect(headIn(get('a'))).toMatchObject({ stage: 'design', claim: { status: 'open', since: null } })
  })
})

describe('eine Datei im Ordner, die der neuen Akte nicht im Weg steht', () => {
  it.each([
    ['README.md', 'eine README mit Frontmatter', '---\ntitle: Akten\n---\n\n# Akten\n'],
    [
      'pr-csv.md',
      'eine gekoppelte Akte der Fassung 4 ohne Branch',
      '---\nschema_version: 4\nid: pr-csv\ntitle: T\nazure_devops: {repository: o/p/r, number: 12}\n---\nText\n'
    ]
  ])('%s: %s', (name, _, text) => {
    writeFileSync(join(folder, name), text)
    expect(run(['--sync'], [pull(8, 'b')]).status).toBe(0)
    expect(readFileSync(join(folder, name), 'utf8')).toBe(text)
    expect(get('b')).toContain('number: 8')
  })
  it.each([
    ['pr-x.md', '---\ntitle: T\n---\nText\n'],
    ['csv.md', '---\nid: csv\ntitle: T\n---\nText\n'],
    ['csv.md', '---\nschema_version: neu\ntitle: T\n---\nText\n']
  ])('sperrt weiter, wenn sie eine Akte sein kann: %s', (name, text) => {
    writeFileSync(join(folder, name), text)
    const ran = run(['--sync'], [pull(8, 'b')])
    expect(ran.status).toBe(1)
    expect(ran.stderr).toContain('erst reparieren')
    expect(readdirSync(folder)).toEqual([name])
  })
})
