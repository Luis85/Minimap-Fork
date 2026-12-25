/**
 * Dieselben Akten wie in `tests/unit/main/pull-requests/files.test.ts`, geschrieben von den Skripten der Skills (KIT-27):
 * Beim Schreiben geht kein Feld und kein Wert verloren, sonst brechen sie ab und die Datei bleibt, wie sie ist.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import {
  blockersOf,
  isLossy,
  migrate,
  parseRecordFile,
  renderRecord,
  triageMeta,
  updateMeta
} from '../../../scripts/lib/pr-record.mjs'

vi.setConfig({ testTimeout: 60_000 })
const now = '2026-12-25T10:00:00.000Z'
const script = join(process.cwd(), '.claude/skills/claim-pr/pr-record.mjs')
const record = (lines: string, version = 3) =>
  `---\nschema_version: ${version}\nid: csv\ntitle: Test\nbranch: b\n${lines}\n---\nText\n`

describe('isLossy', () => {
  it.each([
    ['ein doppelter Schlüssel mit zwei Werten', 'notiz: x\nnotiz: y'],
    ['ein doppelter Schlüssel, Zahl und Text', '1: a\n"1": b'],
    ['zwei leere Schlüssel', ': a\n: b'],
    ['ein doppelter Schlüssel in einem Abschnitt', 'eigen:\n  a: 1\n  a: 2'],
    ['ein doppelter Schlüssel in github', 'github: {number: 7, eigen: 1, eigen: 2}'],
    ['eine zu große Zahl', 'eigen: 12345678901234567890'],
    ['ein unbekanntes Tag', 'eigen: !geheim x'],
    ['eine einzelne Klammer', '}\nnotiz: x'],
    ['Text, den der Leser ohne Fehler übergeht', '? notiz\n- x'],
    ['ein Alias, den der Leser ohne Fehler übergeht', '? eigen\n- *weg'],
    ['ein Tag, den der Leser ohne Fehler übergeht', '? eigen\n- !weg'],
    ['ein doppelter Schlüssel mit demselben Wert', 'notiz: x\nnotiz: x'],
    ['ein Kommentar ohne Leerzeichen', 'issues: [#12, #13]'],
    ['ein zweites Dokument', '--- *a'],
    ['ein Verweis', 'eigen: &a x\nnotiz: *a']
  ])('nennt einen Kopf, der sich nicht ohne Verlust neu schreiben lässt: %s', (_, lines) => {
    expect(isLossy(record(lines))).toBe(true)
  })
  it.each(['eigen: bleibt', 'constructor: x', '__proto__: {a: 1}', 'eigen: 1.10 # so', ': a'])(
    'lässt jeden anderen zu: %s',
    (lines) => expect(isLossy(record(lines))).toBe(false)
  )
})

describe('fremde Felder in den Skripten', () => {
  const foreign = [
    'eigen: {"a: b": [1, [2, {c: .inf}], []], "": x, "null": y, "1": z}',
    'constructor: x',
    'prototype: y',
    '__proto__: {a: 1}',
    'local_merged_at: 2026-01-02',
    'claim: {status: open, since: null, eigen: 1}'
  ].join('\n')
  const headOf = (text: string) => parse(text.split('\n---\n')[0]!.slice(4)) as Record<string, unknown>
  /** Die Angaben aus `foreign`, wie sie im Kopf stehen; `Object.entries`, weil `toEqual` `__proto__` übergeht. */
  const foreignOf = (text: string) =>
    Object.entries(headOf(text)).filter(([key]) =>
      /^(eigen|constructor|prototype|__proto__|local_merged_at)$/.test(key)
    )
  const pull = { number: 7, title: 'Test', url: 'u', headRefName: 'b', state: 'OPEN', labels: [], assignees: [] }

  it('bleiben bei jedem Schritt, auch beim Koppeln', () => {
    const text = record(foreign)
    const { meta } = parseRecordFile(text)!
    for (const pr of [null, pull]) {
      const next = renderRecord(updateMeta(meta, pr, { now, stage: 'design' }), 'Text', '')
      expect(foreignOf(next)).toHaveLength(5)
      expect(new Map(foreignOf(next))).toEqual(new Map(foreignOf(text)))
      expect(headOf(next)['claim']).toMatchObject({ eigen: 1 })
    }
  })
  it('bleiben in github, in Blockern und beim Heben einer alten Fassung', () => {
    const github = { ...pull, html_url: 'u', labels: ['x'], assignees: [], eigen: 1, node_id: 'n' }
    const linked = parseRecordFile(record(`github: ${JSON.stringify(github)}`))!.meta
    expect(updateMeta(linked, pull, { now }).github).toMatchObject({ eigen: 1, labels: [] })
    const listed = { number: 7, html_url: 'u', state: 'open', labels: [], assignees: [] }
    expect(triageMeta(linked, listed, now)?.github).toMatchObject({ eigen: 1, labels: [] })
    const blockers = [
      { ref: 'a', kind: 'other' as const, reason: 'eins', since: now, eigen: 1 },
      { ref: 'a', kind: 'other' as const, reason: 'zwei', since: now }
    ]
    expect(blockersOf(blockers, { block: 'a', reason: 'neu', now })).toEqual([
      blockers[1],
      { ...blockers[0], reason: 'neu' }
    ])
    expect(migrate({ schema_version: 2, owner: 'Kim', assignees: ['Rae'], eigen: 1 })).toMatchObject({
      assignees: ['Kim', 'Rae'],
      eigen: 1
    })
    const first = { schema_version: 1, number: 7, title: 'T', head: 'b', claim: { owner: 'Kim', eigen: 2 }, eigen: 1 }
    expect(migrate(first)).toMatchObject({ eigen: 1, claim: { eigen: 2 }, github: { number: 7 } })
    expect(migrate(first)).not.toHaveProperty('head')
  })
})

describe('claim-pr/pr-record.mjs als Prozess', () => {
  let dir = ''
  let file = ''
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'minimap-akte-'))
    mkdirSync(join(dir, '.minimap', 'pull-requests'), { recursive: true })
    file = join(dir, '.minimap', 'pull-requests', 'csv.md')
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))
  const run = (args: string[], input = '') =>
    spawnSync(process.execPath, [script, ...args, '--dir', dir], { encoding: 'utf8', input })
  const pull = { number: 7, id: 'x', title: 'Neu', headRefName: 'b', url: 'u', body: '<!-- minimap-pr: csv -->' }
  const row = { number: 7, html_url: 'u', state: 'open', labels: [{ name: 'neu' }], assignees: [] }

  it.each([
    ['--set', ['--set', '--id', 'csv', '--stage', 'design'], '', record('1: a\n"1": b')],
    ['--set bei fehlerhaftem YAML', ['--set', '--id', 'csv', '--stage', 'design'], '', record('eigen: 1\neigen: 2')],
    ['--sync', ['--sync'], JSON.stringify(pull), record('eigen: 12345678901234567890')],
    ['--sync ohne lesbaren Kopf', ['--sync'], JSON.stringify(pull), 'id: csv\n---\nNur Text\n'],
    ['--migrate', ['--migrate'], '', record('eigen: 12345678901234567890', 2)],
    [
      '--triage',
      ['--triage'],
      JSON.stringify([row]),
      record('eigen: 12345678901234567890\ngithub: {number: 7, url: u, labels: [], assignees: []}')
    ]
  ] as const)('bricht ab und lässt die Datei, wie sie ist: %s', (_, args, input, text) => {
    writeFileSync(file, text)
    const { status, stderr } = run([...args], input)
    expect(readFileSync(file, 'utf8')).toBe(text)
    expect(readdirSync(join(file, '..'))).toEqual(['csv.md'])
    expect(status).toBe(1)
    expect(stderr).not.toBe('')
  })
  it('ändert eine Akte mit fremden Feldern und behält sie', () => {
    writeFileSync(file, record('eigen: {a: 1}\nconstructor: x'))
    expect(run(['--set', '--id', 'csv', '--stage', 'design']).status).toBe(0)
    expect(readFileSync(file, 'utf8')).toMatch(/\nstage: "design"\n[^]*\neigen:\n {2}a: 1\nconstructor: "x"\n/)
  })
})
