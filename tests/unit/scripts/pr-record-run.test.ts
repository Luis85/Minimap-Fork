// Der Ablauf des Skripts für die Akten im selben Prozess (delivery-system/07): je Schalter ein Weg, dazu was es ablehnt. Was es
// als Programm tut, prüfen die übrigen `pr-record-*.test.ts` am Bündel.
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FIELDS, parseRecordFile, type PrMeta } from '../../../scripts/lib/pr-record.mjs'
import { runRecord } from '../../../scripts/pr-record/run.mjs'

let dir = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-pr-record-run-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

function run(args: string[], input: unknown = ''): { code: number; out: string; err: string } {
  let out = ''
  let err = ''
  const code = runRecord([...args, '--dir', dir], {
    input: () => JSON.stringify(input),
    out: (text) => void (out += text),
    err: (text) => void (err += text)
  })
  return { code, out: out.trim(), err: err.trim() }
}

const meta = (file: string): PrMeta | undefined => parseRecordFile(readFileSync(file, 'utf8'))?.meta
const created = (...more: string[]): string =>
  run(['--new', '--title', 'Probe', '--branch', 'feature/probe', ...more]).out
const records = (): string[] => readdirSync(join(dir, '.minimap', 'pull-requests'))

const pull = {
  number: 7,
  title: 'Probe auf GitHub',
  url: 'https://github.com/beispiel/projekt/pull/7',
  state: 'OPEN',
  headRefName: 'feature/probe',
  baseRefName: 'main',
  labels: [{ name: 'stage:in-review' }],
  assignees: [],
  comments: [],
  body: 'Eine Probe.',
  createdAt: '2027-01-02T10:00:00Z',
  updatedAt: '2027-01-02T10:00:00Z'
}

describe('ohne GitHub', () => {
  it('--fields nennt die Felder und legt nichts an', () => {
    expect(run(['--fields'])).toEqual({ code: 0, out: FIELDS, err: '' })
    expect(readdirSync(dir)).toEqual([])
  })

  it('--new übernimmt Stufe, Bereiche und die Vorlage der Beschreibung', () => {
    writeFileSync(join(dir, 'PULL_REQUEST_TEMPLATE.md'), '## Worum es geht\n\n**Was:** …\n')
    const file = created('--stage', 'design', '--features', 'kosten,git')
    expect(meta(file)).toMatchObject({ branch: 'feature/probe', stage: 'design', features: ['kosten', 'git'] })
    expect(readFileSync(file, 'utf8')).toContain('## Worum es geht')
  })

  it('--set ändert nur das Genannte und vermerkt, wer mitarbeitet', () => {
    const file = created()
    const id = String(meta(file)?.id)
    expect(
      run(['--set', '--id', id, '--features', '', '--contributor', 'beispiel', '--worktree', 'ort'])
    ).toMatchObject({ code: 0, out: file })
    expect(meta(file)).toMatchObject({ id, title: 'Probe', stage: 'ideation', features: [] })
    expect(readFileSync(file, 'utf8')).toMatch(/## Mitarbeit\n+- \d{4}-\d\d-\d\d · beispiel · ort/)
  })

  it('--migrate lässt eine aktuelle Akte, wie sie ist', () => {
    const file = created()
    const before = readFileSync(file, 'utf8')
    expect(run(['--migrate'])).toEqual({ code: 0, out: '', err: '' })
    expect(readFileSync(file, 'utf8')).toBe(before)
  })
})

describe('mit GitHub', () => {
  it('--sync verknüpft die Akte ihres Branchs und legt für einen fremden eine neue an', () => {
    const file = created()
    const other = { ...pull, number: 8, headRefName: 'feature/andere', title: 'Andere' }
    expect(run(['--sync'], [pull, other])).toMatchObject({ code: 0, err: '' })
    expect(meta(file)).toMatchObject({ title: 'Probe auf GitHub', github: { number: 7 } })
    expect(readFileSync(file, 'utf8')).toContain('Eine Probe.')
    expect(records()).toHaveLength(2)
  })

  it('nimmt statt einer Liste auch einen einzelnen Pull Request', () => {
    const { code, out } = run([], pull)
    expect(code).toBe(0)
    expect(meta(out)).toMatchObject({ github: { number: 7 } })
  })

  it('--triage übernimmt Labels und Zuweisungen aus der REST-Liste', () => {
    const { out: file } = run([], pull)
    const listed = { number: 7, html_url: pull.url, state: 'open', labels: [{ name: 'P1' }], assignees: [] }
    expect(run(['--triage'], [listed])).toEqual({ code: 0, out: file, err: '' })
    expect(meta(file)).toMatchObject({ stage: 'in-review', github: { labels: ['P1'] } })
  })

  it('--triage nennt einen Pull Request ohne Akte und macht mit den übrigen weiter', () => {
    const { code, err } = run(['--triage'], [[{ number: 9 }], [{ number: 10 }]])
    expect({ code, err }).toEqual({ code: 1, err: '#9 separat prüfen\n#10 separat prüfen' })
  })
})

describe('lehnt ab, ohne etwas zu schreiben', () => {
  it.each([
    ['eine unbekannte Stufe', ['--new', '--title', 'a', '--branch', 'b', '--stage', 'fertig'], 'Unbekannte Stufe'],
    ['--new ohne Branch', ['--new', '--title', 'a'], '--new braucht --title und --branch'],
    ['--set mit unbekannter ID', ['--set', '--id', 'pr-fehlt'], 'Kein Datensatz mit der ID pr-fehlt'],
    ['--features ohne Wert', ['--new', '--title', 'a', '--branch', 'b', '--features'], '--features braucht Namen']
  ])('%s', (_name, args, reason) => {
    const { code, err } = run(args)
    expect(code).toBe(1)
    expect(err).toContain(reason)
    expect(readdirSync(dir)).toEqual([])
  })

  it('ein gescheiterter Aufruf wirkt im nächsten nicht nach', () => {
    expect(run(['--set', '--id', 'pr-fehlt']).code).toBe(1)
    expect(run(['--fields'])).toMatchObject({ code: 0, err: '' })
  })
})
