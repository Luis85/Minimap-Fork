/**
 * Neben welcher Akte keine neue entstehen darf (E295, E296), direkt an `record-folder.mjs`. Dieselben Zusagen durch das
 * Skript als Prozess prüfen `pr-record-zweite.test.ts` und `pr-record-ordner.test.ts`.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { readRecordFolder, refuseNamed, refuseNew, refuseSynced } from '../../../scripts/lib/record-folder.mjs'
import { Refused } from '../../../scripts/lib/record-file.mjs'

let folder = ''
beforeEach(() => (folder = mkdtempSync(join(tmpdir(), 'minimap-aktenordner-'))))
afterEach(() => rmSync(folder, { recursive: true, force: true, maxRetries: 5 }))

const head = (lines: string) => `---\n${lines}\n---\n\n# Alt\n\nText.\n`
const record = (lines: string, version = 3) => head(`schema_version: ${version}\nid: pr-alt\ntitle: Alt\n${lines}`)
/** Zwei gleiche Schlüssel beschädigen den Kopf. */
const broken = (lines: string) => record(`${lines}\neigen: 1\neigen: 2`)
const github = (number: number) => `github: {number: ${number}, url: u${number}, state: open, labels: []}`

function folderOf(files: Record<string, string | Buffer>) {
  for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text)
  return readRecordFolder(folder)
}

describe('Was im Ordner eine Akte sein kann', () => {
  it.each([
    ['nach dem Namen', 'pr-neu.md', 'Nur Text.', true],
    ['nach der Fassung im Kopf', 'a.md', record('branch: b', 9), true],
    ['nach der ID im Kopf', 'b.md', head('id: b'), true],
    ['mit einem Kopf voller Fehler', 'c.md', broken('branch: b'), true],
    ['mit einer Fassung vor der ersten Überschrift', 'd.md', 'schema_version: 3\n\n# Alt', true],
    ['eine README nicht', 'README.md', '# Akten\n\nschema_version: 3', false],
    ['ein Kopf mit fremder ID nicht', 'e.md', head('id: anders'), false]
  ])('%s', (_, name, text, possible) => {
    expect(folderOf({ [name]: text }).locked).toMatchObject([{ possible }])
  })

  it('Eine neuere Fassung ist nicht beschädigt', () => {
    expect(folderOf({ 'pr-alt.md': record('branch: b', 9) }).locked).toMatchObject([{ possible: true, damaged: false }])
  })
})

describe('Eine Akte aus dem Abgleich entsteht nicht', () => {
  it.each([
    ['neben einer beschädigten für denselben Branch', broken('branch: zweig'), 'keine zweite Akte'],
    ['neben einer beschädigten ohne lesbaren Branch', broken('stage: design'), 'ihr Branch ist nicht lesbar'],
    ['neben einer neueren Fassung ohne Branch und Nummer', record('stage: design', 9), 'sie könnte die Akte'],
    ['neben einer neueren Fassung mit demselben Branch', record('branch: zweig', 9), 'keine zweite Akte']
  ])('%s', (_, text, reason) => {
    const files = folderOf({ 'pr-alt.md': text })
    expect(() => refuseSynced(files, 'zweig')).toThrow(Refused)
    expect(() => refuseSynced(files, 'zweig')).toThrow(reason)
  })

  it.each([
    ['neben einer neueren Fassung mit anderem Branch', record('branch: anders', 9)],
    ['neben einer neueren Fassung mit Nummer', record(github(5), 9)],
    ['neben Fassung 4 ohne Branch: Sie hat keinen', record('stage: design', 4)],
    ['neben einer README', '# Akten']
  ])('doch: %s', (_, text) => {
    const name = text.startsWith('#') ? 'README.md' : 'pr-alt.md'
    expect(() => refuseSynced(folderOf({ [name]: text }), 'zweig')).not.toThrow()
  })
})

describe('Meint der Aufruf eine Akte, die kein Skript schreibt', () => {
  const found = (id: string, number?: number) => ({ meta: { id, github: number ? { number } : null } }) as never

  it('scheitert er mit ihrer ID, ihrer Markierung oder ihrer Nummer', () => {
    const { locked } = folderOf({ 'pr-alt.md': broken(`branch: b\n${github(5)}`) })
    expect(() => refuseNamed(locked, { id: 'pr-alt' }, null)).toThrow('der Aufruf meint diese Akte')
    expect(() => refuseNamed(locked, { marker: 'pr-alt' }, null)).toThrow(Refused)
    expect(() => refuseNamed(locked, { number: 5 }, null)).toThrow(Refused)
    expect(() => refuseNamed(locked, { id: 'pr-neu', number: 6 }, null)).not.toThrow()
  })

  it('zählt neben einer heilen nur, was ausdrücklich die beschädigte nennt', () => {
    const { locked } = folderOf({ 'pr-alt.md': broken(`branch: b\n${github(5)}`) })
    expect(() => refuseNamed(locked, { number: 5 }, found('pr-neu'))).not.toThrow()
    expect(() => refuseNamed(locked, { marker: 'pr-alt', number: 5 }, found('pr-neu'))).toThrow(Refused)
    // Ist die heile schon mit dem Pull Request gekoppelt, gilt nur noch --id.
    expect(() => refuseNamed(locked, { marker: 'pr-alt', number: 5 }, found('pr-neu', 5))).not.toThrow()
    expect(() => refuseNamed(locked, { id: 'pr-alt', number: 5 }, found('pr-neu', 5))).toThrow(Refused)
  })

  it('nennt eine neuere Fassung ohne den Rat, sie zu reparieren', () => {
    const { locked } = folderOf({ 'pr-alt.md': record('branch: b', 9) })
    expect(() => refuseNamed(locked, { id: 'pr-alt' }, null)).toThrow(/^(?!.*reparieren)/)
  })
})

describe('Eine Akte auf ausdrücklichen Wunsch', () => {
  it('entsteht neben einer beschädigten ohne lesbaren Branch, mit einem Hinweis', () => {
    expect(refuseNew(folderOf({ 'pr-alt.md': broken('stage: design') }), 'zweig')).toEqual([
      expect.stringContaining('zweig steht nicht darin')
    ])
    expect(refuseNew(folderOf({ 'pr-alt.md': broken('branch: anders') }), 'zweig')).toEqual([])
  })

  it('entsteht nicht, wenn die beschädigte den Branch nennt, auch ohne UTF-8', () => {
    expect(() => refuseNew(folderOf({ 'pr-alt.md': broken('notiz: zweig') }), 'zweig')).toThrow('steht darin')
    const latin = Buffer.from(broken('notiz: für-zwei'), 'latin1')
    expect(() => refuseNew(folderOf({ 'pr-alt.md': latin }), 'für-zwei')).toThrow('steht darin')
  })

  it('entsteht nicht, wenn die Nummer der beschädigten in einer anderen Akte zum Branch gehört', () => {
    const files = folderOf({
      'pr-alt.md': broken(github(5)),
      'pr-neu.md': record(`branch: zweig\n${github(5)}`).replace('id: pr-alt', 'id: pr-neu')
    })
    expect(() => refuseNew(files, 'zweig')).toThrow('#5 gehört zum Branch zweig')
  })
})
