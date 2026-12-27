/**
 * Was der Abgleich mit GitHub neben einer beschädigten Akte noch tut (E296, native-pull-requests/29): Ist ihr Branch
 * lesbar, bleibt nur dieser gesperrt, sonst entsteht keine neue Akte. Vorhandene, unbeschädigte gleicht er immer ab.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RECORD_SCRIPT, contents, recordFolder } from './pr-record-eingriff.testutil'

vi.setConfig({ testTimeout: 60_000 })
let dir = ''
let folder = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'minimap-akte-abgleich-'))
  folder = recordFolder(dir)
})
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))

const run = (args: readonly string[], input: unknown) =>
  spawnSync(process.execPath, [RECORD_SCRIPT, ...args, '--dir', dir], {
    encoding: 'utf8',
    input: JSON.stringify(input)
  })
const put = (id: string, text: string) => writeFileSync(join(folder, `${id}.md`), text)
const pull = (number: number, branch: string, id = '') => ({
  ...{ number, id: `PR_${number}`, title: 'Neu', headRefName: branch, url: `u${number}`, state: 'OPEN' },
  body: id && `<!-- minimap-pr: ${id} -->`
})
const record = (id: string, lines: string, version = '3') =>
  `---\nschema_version: ${version}\nid: ${id}\ntitle: Alt\n${lines}\n---\n\n# Alt\n\nText.\n`
const github = (number: number) => `github: {number: ${number}, url: u${number}, state: open, labels: []}`
const azure = 'github: null\nazure_devops: {repository: o/p/r, number: 12, state: open, draft: false, head_sha: null}'
const versionFour = record('pr-alt', `branch: null\n${azure}`, '4')
const damagedFour = versionFour.replace('branch: null', 'branch: null\neigen: !fremd text')
const conflict = '<<<<<<< HEAD\nbranch: alt\n=======\nbranch: "neu"\n>>>>>>> main'
/** Beide Wege des Abgleichs: die Liste und ein einzelner Pull Request ohne Schalter. */
const ways = [
  ['--sync', (one: unknown) => run(['--sync'], [one])],
  ['ohne Schalter', (one: unknown) => run(['--assignee', 'kim'], one)]
] as const

describe.each(ways)('der Abgleich %s', (_, sync) => {
  it.each([
    ['doppelter Schlüssel', record('pr-alt', 'branch: alt\neigen: 1\neigen: 2')],
    ['offene Klammer', record('pr-alt', `branch: alt\neigen: {a: 1\n${github(5)}`)],
    ['Konfliktmarken', record('pr-alt', `branch: alt\n${conflict.replaceAll('branch', 'stage')}`)],
    ['eine zu große Zahl', record('pr-alt', 'branch: alt\neigen: 12345678901234567890')]
  ])('sperrt nur den Branch einer beschädigten Akte, wenn er lesbar ist: %s', (_name, text) => {
    put('pr-alt', text)
    expect(sync(pull(7, 'alt')).status).toBe(1)
    expect(contents(folder)).toEqual({ 'pr-alt.md': text })
    expect(sync(pull(8, 'anders')).status).toBe(0)
    expect(Object.keys(contents(folder))).toHaveLength(2)
    expect(contents(folder)['pr-alt.md']).toBe(text)
  })

  it.each([
    ['zwei Werte in Konfliktmarken', record('pr-alt', conflict)],
    ['kein Text', record('pr-alt', 'branch: [alt]\n}')],
    ['leer', record('pr-alt', 'branch:', '"3"')],
    ['Fassung 4 mit unbekanntem Tag', damagedFour],
    ['Nummer lesbar, Branch nicht', record('pr-alt', `${github(5)}\n}`)],
    ['Nummer und Kopf lesbar, Branch nicht', record('pr-alt', github(5), '"3"')],
    ['ohne Branch, aber nicht ohne Verlust zu schreiben', record('pr-alt', `${github(5)}\neigen: 12345678901234567890`)]
  ])('legt keine neue Akte an, wenn ihr Branch nicht lesbar ist, und gleicht vorhandene ab: %s', (_name, text) => {
    put('pr-alt', text)
    put('pr-gekoppelt', record('pr-gekoppelt', `branch: a\n${github(8)}`))
    put('pr-lokal', record('pr-lokal', 'branch: b'))
    const ran = sync(pull(7, 'anders'))
    expect(ran.stderr).toMatch(/pr-alt\.md: .*ihr Branch ist nicht lesbar.*erst reparieren/)
    expect(ran).toMatchObject({ status: 1, stdout: '' })
    expect(Object.keys(contents(folder))).toHaveLength(3)
    expect(sync(pull(8, 'a')).status).toBe(0)
    expect(sync(pull(9, 'b')).status).toBe(0)
    const after = contents(folder)
    expect(after['pr-alt.md']).toBe(text)
    expect(after['pr-gekoppelt.md']).toContain('title: "Neu"')
    expect(after['pr-lokal.md']).toContain('number: 9')
  })

  it('legt neben einer heilen Fassung 4 ohne Branch eine neue Akte an', () => {
    put('pr-alt', versionFour)
    expect(sync(pull(7, 'anders')).status).toBe(0)
    const { 'pr-alt.md': old, ...others } = contents(folder)
    expect(old).toBe(versionFour)
    expect(Object.values(others)).toEqual([expect.stringContaining('number: 7')])
  })

  it.each([
    ['ohne lesbaren Kopf', record('pr-alt', `branch: a\n${github(8)}\n}`)],
    ['mit lesbarem Kopf', record('pr-alt', `branch: a\n${github(8)}`, '"3"')]
  ])('gleicht eine heile Akte auch ab, wenn eine beschädigte denselben Pull Request nennt: %s', (_name, text) => {
    put('pr-alt', text)
    put('pr-heil', record('pr-heil', `branch: a\n${github(8)}`))
    for (const marker of ['', 'pr-heil', 'pr-alt']) expect(sync(pull(8, 'a', marker))).toMatchObject({ status: 0 })
    expect(contents(folder)['pr-heil.md']).toContain('title: "Neu"')
    expect(contents(folder)['pr-alt.md']).toBe(text)
  })

  it('legt keine an, wenn die beschädigte dieselbe Nummer oder ID nennt, auch auf einem anderen Branch', () => {
    const text = record('pr-alt', `branch: alt\n${github(8)}\n}`)
    writeFileSync(join(folder, 'pr-anders-benannt.md'), text)
    for (const one of [pull(8, 'neu'), pull(9, 'neu', 'pr-alt')]) {
      const ran = sync(one)
      expect(ran.stderr).toMatch(/pr-anders-benannt\.md: .*erst reparieren/)
      expect(ran.status).toBe(1)
    }
    expect(contents(folder)).toEqual({ 'pr-anders-benannt.md': text })
  })
})

it.each(ways)(
  'lässt eine lokal gemergte Akte und legt für einen neuen Pull Request ihres Branchs eine an (A4): %s',
  (_, sync) => {
    const text = record('pr-alt', 'branch: alt\nlocal_merged_at: "2026-12-01T10:00:00.000Z"')
    put('pr-alt', text)
    expect(sync(pull(7, 'alt'))).toMatchObject({ status: 0 })
    const { 'pr-alt.md': old, ...others } = contents(folder)
    expect(old).toBe(text)
    expect(Object.values(others)).toEqual([expect.stringContaining('number: 7')])
    expect(Object.values(others)[0]).not.toContain('local_merged_at')
  }
)

it('--sync fährt nach einem gesperrten Pull Request mit den übrigen fort', () => {
  put('pr-alt', record('pr-alt', 'branch: alt\n}'))
  const ran = run(['--sync'], [pull(7, 'alt'), pull(8, 'neu')])
  expect(ran.status).toBe(1)
  expect(ran.stdout.trim().split('\n')).toHaveLength(1)
  expect(Object.keys(contents(folder))).toHaveLength(2)
})

it('--sync gleicht neben einer Fassung 4 mit unbekanntem Tag vorhandene Akten im selben Aufruf ab', () => {
  put('pr-alt', damagedFour)
  put('pr-heil', record('pr-heil', `branch: alt\n${github(8)}`))
  const ran = run(['--sync'], [pull(7, 'anders'), pull(8, 'alt')])
  expect(ran).toMatchObject({ status: 1, stdout: expect.stringContaining('pr-heil.md') })
  expect(ran.stderr).toMatch(/pr-alt\.md: .*ohne Verlust.*ihr Branch ist nicht lesbar/)
  const after = contents(folder)
  expect(Object.keys(after).sort()).toEqual(['pr-alt.md', 'pr-heil.md'])
  expect(after['pr-alt.md']).toBe(damagedFour)
  expect(after['pr-heil.md']).toContain('title: "Neu"')
})
