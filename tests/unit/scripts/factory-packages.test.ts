/** Kopf und Prüfung der Paketdateien eines Vorhabens (`.claude/skills/factory/packages.mjs`), ohne Git. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { isBranch, readHead, readState, setHead } from '../../../.claude/skills/factory/packages.mjs'
import { packageFile } from './factory-command.testutil'

const COORDINATION = '---\nvorhaben: Kasse\nrepository: kasse/laden\npr: 7\nhead: feature/kasse\n---\n'
const state = (packages: Record<string, Record<string, string>>) => {
  const files = Object.entries(packages).map(([file, head]) => [`pakete/${file}.md`, packageFile(file, head)] as const)
  return readState(7, new Map([['KOORDINATION.md', COORDINATION], ...files]))
}
const free = (packages: Record<string, Record<string, string>>) =>
  state(packages)
    .packages.filter((one) => one.frei)
    .map((one) => one.nr)

describe('Kopf', () => {
  it.each(['\n', '\r\n'])('setzt nur die genannten Felder; Unbekanntes, Kommentare und Text bleiben (%j)', (eol) => {
    const text = ['---', 'eigen: {a: 1}', 'status: offen  # noch', 'liste:', '  - x', '---', 'worker: Text', ''].join(
      eol
    )
    const expected = text.replace('offen', 'vergeben').replace(`- x${eol}`, () => `- x${eol}worker: $&${eol}`)
    expect(setHead(text, { status: 'vergeben', worker: '$&' })).toBe(expected)
  })

  it('liest Werte, Listen und Anführungszeichen und wirft Steuerzeichen weg', () => {
    const text = `---\ntitel: "a: b # c"\nbraucht: ['01', 2]\nliste:\n  - x\n  - y\nboese: a\u001b[31m\n---\n`
    expect(Object.fromEntries(readHead(text) ?? [])).toEqual({
      ...{ titel: 'a: b # c', braucht: ['01', '2'], liste: ['x', 'y'], boese: 'a [31m' }
    })
    expect(readHead('# ohne Kopf')).toBeNull()
  })
})

describe('Stand', () => {
  it('berechnet, was frei ist: offen, und jeder Blocker ist übernommen', () => {
    const done = { status: 'übernommen', worker: 'kim' }
    const later = { '02-b': { braucht: '[1]' }, '03-c': { braucht: '[01, 02]' } }
    expect(free({ '01-a': done, ...later })).toEqual(['02'])
    expect(free({ '01-a': { ...done, status: 'übernommen'.normalize('NFD') }, ...later })).toEqual(['02'])
    expect(free({ '01-a': { status: 'geliefert', worker: 'kim', commit: 'abcdef1' }, ...later })).toEqual([])
  })

  it.each([
    [{ '01-a': { braucht: '[09]' } }, 'braucht 09, das es nicht gibt'],
    [
      { '01-a': { braucht: '[02]' }, '02-b': { braucht: '[01]' }, '03-c': { braucht: '[01]' } },
      'Kreis: 01, 02 brauchen'
    ],
    [{ '01-a': { braucht: '[01]' } }, 'Kreis: 01 brauchen'],
    [{ '01-a': {}, '01-b': {} }, 'Nummer 01 ist doppelt'],
    [{ '01-a': { status: 'vergeben' } }, 'ohne `worker`'],
    [{ '01-a': { status: 'geliefert', worker: 'kim' } }, 'ohne `commit`'],
    [{ '01-a': { status: 'fertig' } }, 'Status „fertig“ unbekannt'],
    [{ '01-a': { 'x: 1\nstatus': 'offen' } }, '`status` steht mehrfach'],
    [{ '01-a': { paket: '02' } }, '`paket` ist nicht 01'],
    [{ lager: {} }, 'heißt nicht <nn>-<name>.md']
  ])('meldet %j', (packages, finding) => {
    const { findings } = state(packages)
    expect(findings.join('\n')).toContain(finding)
    expect(free(packages)).toEqual([])
  })

  it('nimmt eine Paketdatei nach der Vorlage erst an, wenn der Auftrag ausgefüllt ist', () => {
    const template = readFileSync(join(process.cwd(), '.claude/skills/factory/templates/paket.md'), 'utf8')
    const text = template.replaceAll('<nr>', '7').replaceAll('<name>', 'lager')
    const read = (content: string) =>
      readState(
        7,
        new Map([
          ['KOORDINATION.md', COORDINATION],
          ['pakete/01-lager.md', content]
        ])
      )
    const open = ['Ziel', 'Umfang', 'Fertig, wenn']
    expect(read(text)).toMatchObject({
      findings: open.map((part) => `pakete/01-lager.md: „${part}“ ist nicht ausgefüllt`),
      packages: [{ frei: false }]
    })
    const filled = open.reduce(
      (all, part) => all.replace(new RegExp(`(\\*\\*${part}:\\*\\*) .*`), '$1\n**fett:** x'),
      text
    )
    expect(read(filled)).toMatchObject({ findings: [], packages: [{ frei: true }] })
  })
})

it.each(['-x', '--force', 'a..b', 'a b', 'a;ls', '$(ls)', 'a/', 'a.lock', 'a/.b', 'a@{1}', 'a:b', '', 'a//b', 'a`b'])(
  'weist den Branch-Namen „%s“ ab',
  (name) => expect(isBranch(name)).toBe(false)
)
it.each(['main', 'pr-369/stand-m3', 'feature/größe_2.1'])('nimmt den Branch-Namen %s', (name) =>
  expect(isBranch(name)).toBe(true)
)
