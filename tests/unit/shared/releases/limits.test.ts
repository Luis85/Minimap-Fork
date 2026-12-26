/**
 * Eine fremde Release-Datei hält den Hauptprozess nicht an (releases/27): Lesen und Speichern sind bis
 * `MAX_RELEASE_BYTES` schnell fertig oder nennen einen Grund. Gemessen in Rechenzeit, verglichen mit vielen kleinen
 * Dateien: So gilt dieselbe Grenze auf jedem Rechner.
 */
import { describe, expect, it } from 'vitest'
import { Lexer, parseDocument } from 'yaml'
import { MAX_RELEASE_BYTES, type ReleaseChange } from '@src/shared/releases/change'
import { MAX_RELEASE_HEAD, MAX_RELEASE_TOKENS, readRelease } from '@src/shared/releases/read'
import { changedRelease } from '@src/shared/releases/write'
import { cpuTime } from '../cpu-time.testutil'

/**
 * So oft so lange wie `manySmall` dürfen Lesen und Speichern je rechnen. Wächst die Zeit gleichmäßig mit der Datei,
 * bleibt das Verhältnis klein: Gemessen ist höchstens das 7,4-Fache (205 zu 28 ms). Die halbe Sekunde aus Kriterium 2
 * des Tickets war auf demselben Rechner das 18-Fache; auf einem langsamen Runner reichte sie nicht.
 */
const ALLOWED = 15
/** Eine feste Zahl, nicht `MAX_RELEASE_TOKENS`: Mit einer höheren Grenze wüchse sonst auch, was erlaubt ist. */
const SMALL_TOKENS = 30_000
const fileName = '1.0.0.md'
const file = (yaml: string, body = '\nZiel.\n'): string => `---\nversion: "1.0.0"\n${yaml}\n---\n${body}`

const RENAME: ReleaseChange['fields'] = { name: 'Neu' }
const EVERYTHING: ReleaseChange['fields'] = {
  name: 'Neu',
  plannedReleaseDate: '2027-01-15',
  releaseDate: '2027-01-16',
  status: 'released',
  scope: [{ kind: 'epic', id: 'x' }],
  shipped: ['a/01'],
  criteria: [{ title: 'Eins', done: true }],
  followUps: ['b/02']
}

const save = (source: string, fields: ReleaseChange['fields'], releaseNotes?: string) =>
  changedRelease(source, { fileName, fields, ...(releaseNotes !== undefined && { releaseNotes }) })

/** Die beste von drei Messungen: Neben anderen Testläufen rechnet der Thread langsamer. */
const measured = (work: () => unknown): number => Math.min(...[1, 2, 3].map(() => cpuTime(work)))

const tokensOf = (yaml: string): number => [...new Lexer().lex(yaml)].length

const SMALL = `version: "1.0.0"
name: "Eins"
scope:
  - ticket: a/01
  - epic: x
criteria:
  - title: Eins
    done: true
`
/** Das Maß: `SMALL_TOKENS` Zeichenfolgen, verteilt auf kleine Köpfe, nur mit `yaml` gelesen. */
function manySmall(): void {
  const files = Math.round(SMALL_TOKENS / tokensOf(SMALL))
  for (let at = 0; at < files; at++) parseDocument(SMALL)
}

function expectFast(source: string): void {
  // Je Datei neu gemessen: Nebenher laufende Tests bremsen beide Seiten.
  const allowed = ALLOWED * measured(manySmall)
  expect(measured(() => readRelease(fileName, source))).toBeLessThan(allowed)
  expect(measured(() => save(source, RENAME))).toBeLessThan(allowed)
  expect(measured(() => save(source, EVERYTHING, '- Neu'))).toBeLessThan(allowed)
}

const keys = (count: number): string => Array.from({ length: count }, (_, at) => `k${at}: 1`).join('\n')
const filled = (unit: string, length: number): string => unit.repeat(Math.max(0, Math.floor(length / unit.length)))
/** `unit` so oft hintereinander, wie die Grenze erlaubt, mit etwas Platz für den Rest der Datei. */
const upToTokens = (unit: string): string => {
  const start = unit.startsWith(' ') ? 'x:\n' : 'x: ['
  const tokens = tokensOf(start + unit.repeat(3)) - tokensOf(start + unit.repeat(2))
  return unit.repeat(Math.min(Math.floor((MAX_RELEASE_TOKENS - 200) / tokens), Math.floor(255_000 / unit.length)))
}

describe('Eine Release-Datei mit sehr viel Fremdem im Kopf', () => {
  it('ist mit den 16.000 Schlüsseln aus dem Ticket beim Lesen und Speichern sofort abgelehnt', () => {
    const source = file(keys(16_000))
    expect(readRelease(fileName, source)).toEqual({ state: 'invalid', reason: 'unreadable' })
    expect(save(source, RENAME)).toEqual({ reason: 'invalid-file' })
    expectFast(source)
  }, 120_000)

  it('lässt sich mit 4.000 fremden Schlüsseln weiter speichern', () => {
    const source = file(`name: Alt\n${keys(4_000)}`)
    expect(save(source, RENAME)).toEqual({ text: source.replace('name: Alt', 'name: "Neu"') })
    expectFast(source)
  }, 120_000)

  it('hat dafür weit mehr Platz, als Minimap je schreibt', () => {
    const scope = Array.from({ length: 1_500 }, (_, at) => ({ kind: 'ticket', id: `bereich/${100 + at}` }) as const)
    const criteria = Array.from({ length: 500 }, (_, at) => ({
      title: `Kriterium ${at}`,
      ticket: `bereich/${100 + at}`
    }))
    const source = file('name: Alt')
    const written = changedRelease(source, { fileName, fields: { scope, criteria } })
    expect(written).toHaveProperty('text')
    expect(readRelease(fileName, 'text' in written ? written.text : '').state).toBe('valid')
  })

  it.each<[string, string]>([
    ['viele Werte', `x: [${upToTokens('1,')}]`],
    ['viele Listen', `x: [${upToTokens('[],')}]`],
    ['viele Abschnitte', `x: [${upToTokens('{a: 1},')}]`],
    ['Listen als Schlüssel', `x: [${upToTokens('[a]: 1,')}]`],
    ['tiefe Listen', `x: [${upToTokens(`${'['.repeat(500)}a #c\n ${']'.repeat(500)},`)}]`],
    [
      'tiefe Listen mit Kommentarzeilen',
      `x: ${'['.repeat(500)}${filled(`${' #\n'.repeat(300)} 1,`, 40_000)}${']'.repeat(500)}`
    ],
    [
      'Leerzeilen in tiefen Abschnitten',
      `x: ${'{a: '.repeat(300)}[${filled(`${'\n'.repeat(900)} b,`, 250_000)}]${'}'.repeat(300)}`
    ],
    ['gefalteter Text', `x: >\n  a\n${filled('   \n', 250_000)}   b\n  c`],
    ['gefalteter Text mit Tabs', `x: >\n  a\n${filled('  \t\n', 250_000)}   b\n  c`],
    ['Kommentarzeilen', `${filled('#\n', 250_000)}x: 1`],
    ['eingerückte Kommentarzeilen', `x:\n${filled('  # c\n', 200_000)}  - 1`],
    ['ein langer Text', `x: "${filled('a ', 250_000)}"`],
    ['Umbrüche in Anführungszeichen', `x: "a${filled('\n \n b', 250_000)}"`],
    ['Anführungszeichen ohne Ende', `x: "${filled('a\n ', 250_000)}`],
    ['eine Zeile mehr als erlaubt', `x: ${filled('a', MAX_RELEASE_HEAD)}`]
  ])(
    'hält nicht auf: %s, fremd',
    (_, foreign) => {
      expectFast(file(`name: Alt\n${foreign}`))
    },
    120_000
  )

  it.each<[string, string]>([
    ['viele Einträge', `scope:\n${upToTokens('  - ticket: a/01\n')}`],
    ['viele Kriterien mit gleichem Titel', `criteria:\n${upToTokens('  - title: Eins\n    done: false\n')}`],
    ['viele leere Einträge', `criteria: [${upToTokens('{},')}]`],
    ['tiefe Listen', `criteria: [${upToTokens(`${'['.repeat(500)}a #c\n ${']'.repeat(500)},`)}]`],
    [
      'tiefe Listen mit Kommentarzeilen',
      `scope: ${'['.repeat(500)}${filled(`${' #\n'.repeat(300)} 1,`, 40_000)}${']'.repeat(500)}`
    ],
    [
      'gefalteter Text',
      `criteria:\n  - title: Eins\n    x: >\n      a\n${filled('       \n', 240_000)}       b\n      c`
    ],
    ['gefalteter Name', `name: >\n  a\n${filled('   \n', 240_000)}   b\n  c`],
    ['Kommentarzeilen', `scope:\n${filled('  # c\n', 200_000)}  - epic: x`]
  ])(
    'hält nicht auf: %s, im geänderten Feld',
    (_, own) => {
      expectFast(file(own))
    },
    120_000
  )

  it.each<[string, string]>([
    ['eine Überschrift aus Leerzeichen', `## Release Notes${filled(' ', 900_000)}x`],
    ['Überschriften', filled('## Release Notes\n', 900_000)],
    ['Leerzeilen', `## Release Notes\n${filled(' \n', 900_000)}x`],
    ['Leerzeilen am Ende', `x${filled('\n', 900_000)}`],
    ['Linien', filled('---\n', 900_000)]
  ])(
    'hält nicht auf: %s, im Text darunter',
    (_, body) => {
      const source = file('name: Alt', body)
      expect(source.length).toBeLessThan(MAX_RELEASE_BYTES)
      expectFast(source)
    },
    120_000
  )
})

describe('Eine Release-Datei mit doppelten Schlüsseln', () => {
  it.each([
    ['einem bekannten', 'name: Alt\nname: Neu'],
    ['einem fremden', 'x: 1\ny: 2\nx: 3'],
    ['einem fremden in der Tiefe', 'x:\n  a: 1\n  a: 2'],
    ['einem in !!omap', 'x: !!omap\n  - a: 1\n  - a: 2'],
    ['einem in !!omap im geänderten Feld', 'criteria: !!omap [a: 1, a: 2]'],
    ['einem in !!omap mit anderer Schreibweise', 'x: !!omap [a: 1, "a": 2]']
  ])('wird mit %s abgelehnt, ohne Ausnahme', (_, yaml) => {
    const source = file(yaml)
    expect(readRelease(fileName, source)).toEqual({ state: 'invalid', reason: 'invalid-yaml' })
    expect(save(source, RENAME)).toEqual({ reason: 'invalid-file' })
    expect(save(source, EVERYTHING)).toEqual({ reason: 'invalid-file' })
  })

  it('bleibt mit einem !!omap ohne doppelte Schlüssel speicherbar', () => {
    const source = file('name: Alt\nx: !!omap [a: 1,   b: 2]')
    expect(save(source, RENAME)).toEqual({ text: source.replace('Alt', '"Neu"') })
  })
})

describe('Ein fremder Kopf in anderer Form', () => {
  it.each([
    [
      'in Klammern',
      '{version: "1.0.0",  name: Alt,   team: {a:   1}}',
      '{version: "1.0.0",  name: "Neu",   team: {a:   1}}'
    ],
    [
      'in Klammern ohne Namen',
      '{version: "1.0.0",  team: {a:   1}}',
      '{version: "1.0.0",  team: {a:   1}, name: "Neu"}'
    ],
    ['eingerückt', '  version: "1.0.0"\n  x:   [1,  2]', '  version: "1.0.0"\n  x:   [1,  2]\n  name: "Neu"'],
    ['mit ? vor dem Schlüssel', '? x\n:   1\nversion: "1.0.0"', '? x\n:   1\nversion: "1.0.0"\nname: "Neu"'],
    ['mit Umbrüchen am Ende', 'version: "1.0.0"\nx: |+\n  a\n\n', 'version: "1.0.0"\nx: |+\n  a\n\n\nname: "Neu"']
  ])('bleibt beim Umbenennen Zeichen für Zeichen stehen: %s', (_, before, after) => {
    const head = (yaml: string): string => `---\n${yaml}\n---\nZiel.\n`
    expect(save(head(before), RENAME)).toEqual({ text: head(after) })
  })

  it('leert eine Liste am Zeilenanfang mit Kommentar dahinter', () => {
    const source = file('scope: # Umfang\n- epic: x')
    const written = changedRelease(source, { fileName, fields: { scope: [] } })
    expect(written).toEqual({ text: file('scope:\n  # Umfang\n  []') })
  })
})
