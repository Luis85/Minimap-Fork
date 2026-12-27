/**
 * Wann der Branch einer beschädigten Akte als lesbar gilt (AS1, native-pull-requests/29): nur, wenn sein Feld sicher ganz
 * dasteht. App und Skripte fragen dieselbe Funktion.
 */
import { describe, expect, it } from 'vitest'
import { recordIdentity, wholeHead } from '@src/shared/damaged-record'
import { isSafeRefName } from '@src/shared/git/ref-name'
import { readYamlHead } from '@src/shared/yaml-head'

const readers = { read: readYamlHead, isBranch: isSafeRefName }
const read = (text: string) => recordIdentity(text, readers)
/** Wie App und Skript: Ein Kopf ohne Fehler zählt als Ganzes. */
const readAll = (text: string) => recordIdentity(text, readers, wholeHead(text, readers))
const start = '---\nschema_version: 3\nid: pr-alt\n'
/** Ein Kopf, der mit diesen Zeilen und einem Fehler am Ende weitergeht. */
const broken = (lines: string) => `${start}${lines}\nbase: main\n}\n---\n\n# Alt\n`

describe('ein Branch, der nicht sicher ganz dasteht, gilt als nicht lesbar, und sein Anfang ist bekannt', () => {
  it.each([
    ['das Ende der Datei', `${start}branch: feature/cs`, 'feature/cs'],
    ['das Ende nach einem Umbruch', `${start}branch: feature/csv\n\n`, 'feature/csv'],
    ['das Ende in der Zeile danach', `${start}branch: feature/csv\nba`, 'feature/csv'],
    ['ein Umbruch darin', broken('branch: feature/cs\nv'), 'feature/cs'],
    ['ein Umbruch mit Leerzeile', broken('branch: feature/cs\n\nv'), 'feature/cs'],
    ['ein Umbruch vor #', `${start}branch: feature/cs\n#v`, 'feature/cs'],
    ['eine eingerückte Zeile', broken('branch: feature/cs\n v'), 'feature/cs'],
    ['ein Anführungszeichen darin', broken('branch: feature/c"sv'), 'feature/c'],
    ['ein Anführungszeichen am Ende', broken('branch: true"'), 'true'],
    ['eine Klammer darin', broken('branch: feature]/csv'), 'feature'],
    ['ein fremdes Zeichen darin', broken('branch: feature/§csv'), 'feature/'],
    ['ein offener Wert', broken('branch: "feature/csv'), 'feature/csv']
  ])('%s', (_, text, cut) => {
    expect(read(text)).toMatchObject({ branch: undefined, cut: [cut] })
  })

  it.each([
    ['ein offenes Anführungszeichen davor', broken('title: "Csv\nbranch: feature/csv')],
    ['ein offenes einfaches davor', broken("title: 'It''s\nbranch: feature/csv")],
    ['eine offene Klammer davor', broken('eigen: {a: [1]\nbranch: feature/csv')],
    ['ein Anker', broken('branch: &f eature/csv')]
  ])('%s', (_, text) => {
    expect(read(text).branch).toBeUndefined()
  })
})

describe('ein Branch, der sicher ganz dasteht, bleibt lesbar', () => {
  it.each([
    ['geschlossene Zeichen davor', broken('title: "a \\" [b"\neigen: [{a: "]"}]\nbranch: feature/csv')],
    ['Zeichen in einem Text davor', broken('title: Csv" {\ntext: |\n  "offen [\nbranch: feature/csv')],
    ['ein Kommentar dahinter', broken("branch: 'feature/csv' # [so")],
    ['ein Kommentar darunter', broken('branch: feature/csv\n# "so')],
    ['ohne Ende des Kopfs vor einer Überschrift', `${start}branch: feature/csv\n\n# Alt\n`]
  ])('%s', (_, text) => {
    expect(read(text)).toMatchObject({ branch: 'feature/csv', cut: [] })
  })
})

/** Zeichen, die Git in einem Namen erlaubt, die aber auch von einem Schaden stammen können. */
const SPECIAL = [
  'fix(csv)',
  'a&b',
  '100%',
  'a=b',
  'feat!x',
  'x$y',
  'a,b',
  'a§b',
  "it's",
  'a"b',
  'a{b}',
  'a;b',
  'a<b>c|d'
]

describe('ein Branch mit Zeichen, die Git erlaubt', () => {
  it.each(SPECIAL)('gilt in einem Kopf ohne Fehler: %s', (branch) => {
    const quoted = JSON.stringify(branch)
    for (const value of [branch, quoted, `'${branch.replaceAll("'", "''")}'`])
      for (const more of ['stage: geplant', 'eigen: 12345678901234567890', '# so\n\n# und so'])
        expect(readAll(`${start}branch: ${value}\n${more}\n---\n\n# Alt\n`)).toMatchObject({ branch })
    expect(readAll(`---\nschema_version: 1\nhead: ${quoted}\n---\n`)).toMatchObject({ branch })
  })

  it.each(SPECIAL)('gilt in Anführungszeichen auch in einem kaputten: %s', (branch) => {
    for (const value of [JSON.stringify(branch), `'${branch.replaceAll("'", "''")}'`])
      expect(readAll(broken(`branch: ${value}`))).toMatchObject({ branch, cut: [] })
  })

  it.each(SPECIAL)('ist ohne sie in einem kaputten zweifelhaft: %s', (branch) => {
    const found = readAll(broken(`branch: ${branch}`))
    expect(found.branch).toBeUndefined()
    expect(found.doubtful).toContain(branch)
    expect(found.doubtful).not.toContain('feature/csv')
  })

  it('kann einer ohne diese Zeichen sein: Auch der gilt als zweifelhaft (AS1)', () => {
    const texts = [broken('branch: "feature/c&sv"'), broken('branch: feature/c&sv')]
    for (const text of [...texts, `${start}branch: feature/c&sv\nstage: geplant\n---\n`])
      expect(readAll(text).doubtful).toContain('feature/csv')
  })

  it('gilt nicht, wenn er aus einer Datei stammt, die kein UTF-8 ist', () => {
    for (const text of [`${start}branch: K\uFFFDln\n---\n`, broken('branch: "K\uFFFDln"')])
      expect(readAll(text).branch).toBeUndefined()
  })
})

describe('ein Kopf ohne Ende', () => {
  it('geht nach einer Kommentarzeile weiter', () => {
    const lines = `${start}title: Csv\n# Stand vom Montag\n`
    expect(readAll(`${lines}branch: feature/csv\nbase: main\n`)).toMatchObject({ branch: 'feature/csv', cut: [] })
    expect(readAll(`${lines}branch: feature/cs`)).toMatchObject({ branch: undefined, cut: ['feature/cs'] })
  })

  it('geht nach einer Leerzeile und einem Kommentar vielleicht weiter: Der Name darunter ist zweifelhaft', () => {
    const lines = `${start}title: Csv\n\n# Stand vom Montag\n`
    expect(readAll(`${lines}branch: feature/csv\nbase: main\n`)).toMatchObject({
      ...{ branch: undefined, doubtful: ['feature/csv'] }
    })
    expect(readAll(`${lines}branch: feature/cs`)).toMatchObject({ branch: undefined, cut: ['feature/cs'] })
  })

  it('endet vor einer Überschrift; was darunter steht, ist höchstens zweifelhaft', () => {
    const text = `${start}branch: feature/csv\n\n# Csv\n\nbranch: anders\nbase: main\n`
    for (const more of ['', '\n---\n\nMehr.\n']) expect(readAll(`${text}${more}`).doubtful).toContain('anders')
    expect(readAll(text)).toMatchObject({ branch: 'feature/csv', doubtful: ['anders'] })
    // Ohne Leerzeile davor kann die Überschrift ein Kommentar sein.
    const unsure = readAll(`${start}branch: feature/csv\n# Csv\nbranch: anders\nText.\n\nMehr.\n`)
    expect([unsure.branch, ...unsure.doubtful]).toContain('feature/csv')
  })
})

it('an jeder Stelle abgeschnitten nennt eine Akte ihren Branch oder keinen, nie einen anderen', () => {
  for (const branch of ['feature/csv', '"feature/csv"', "'feature/csv'", '>-\n  feature/csv']) {
    const text = `${start}title: "Csv"\nbranch: ${branch}\nbase: main\ntickets: [a, b]\n---\n\n# Csv\n`
    const found = Array.from({ length: text.length }, (_, end) => read(text.slice(0, end)).branch)
    expect(new Set(found)).toEqual(new Set([undefined, 'feature/csv']))
  }
})

it('ein fremdes Zeichen oder ein Umbruch an jeder Stelle ergibt nie einen anderen Branch', () => {
  const text = `${start}title: "Csv"\nbranch: feature/csv\nbase: main\n---\n\n# Csv\n`
  const field = text.indexOf('feature/csv')
  for (const char of [
    '\n',
    '\n\n',
    '"',
    "'",
    '[',
    ']',
    '{',
    '}',
    ',',
    '`',
    ' ',
    ' "',
    '|',
    '&',
    '*',
    ':',
    '§',
    '\uFFFD'
  ])
    for (let at = 0; at <= text.length; at++) {
      const { branch } = read(text.slice(0, at) + char + text.slice(at))
      // Vor dem Namen steht nach `branch:` höchstens Leerraum, und dahinter endet er.
      if (branch !== undefined) expect([char, at - field, branch]).toEqual([char, at - field, 'feature/csv'])
    }
})

it('bleibt bei kaputtem Text beliebiger Länge schnell', () => {
  const long = 400_000
  const texts = [
    'branch: a\n'.repeat(long / 10),
    `eigen: "${'\\'.repeat(long)}x"\nbranch: a`,
    `eigen: ${'['.repeat(long)}\nbranch: a`,
    `eigen: ${"'".repeat(long)}\nbranch: a`,
    `${'a: "\n'.repeat(long / 5)}branch: a`,
    `${'a: []\n'.repeat(long / 6)}branch: a`,
    `branch: ${'a'.repeat(long)}`,
    `${'\n'.repeat(long)}branch: a`
  ]
  for (const text of texts) {
    const started = performance.now()
    read(broken(text))
    expect(performance.now() - started, text.slice(0, 12)).toBeLessThan(3_000)
  }
})

/** Der Kopf endet eindeutig, obwohl einer seiner Schlüssel doppelt ist. */
const flowHead = (fields: string, version = 3) =>
  `---\n{schema_version: ${version}, title: Alt, title: Neu, ${fields}} # branch: kommentar, id: kommentar, number: 99\n---\n\n# Alt\n`

describe('geschlossener Flow-Kopf mit doppeltem Schlüssel', () => {
  it.each(['0042', '1.10', '1234e5'])('erkennt %s ohne Tag in seiner Schreibweise', (name) => {
    const text = flowHead(
      `branch: ${name}, id: 1.10, github: {number: 7}, extra: {branch: falsch, id: falsch, github: {number: 88}}`
    )
    expect(readAll(text)).toEqual({ branch: name, cut: [], doubtful: [], numbers: [7], ids: ['1.10'] })
  })

  it('nennt !!int nur als zweifelhaften Branch und behält die Schreibweise', () => {
    expect(readAll(flowHead('branch: !!int 0042'))).toEqual({
      branch: undefined,
      cut: [],
      doubtful: ['0042'],
      numbers: [],
      ids: []
    })
  })

  it('behält verschiedene Branchangaben als Möglichkeiten, ohne eine auszuwählen', () => {
    const found = readAll(flowHead('branch: 0042, branch: 1234e5, extra: {branch: falsch}'))
    expect(found.branch).toBeUndefined()
    expect(new Set(found.doubtful)).toEqual(new Set(['0042', '1234e5']))
    expect(found.cut).toEqual([])
  })

  it('erkennt alle IDs und GitHub-Nummern an den vorgesehenen Stellen', () => {
    const found = readAll(
      flowHead(
        'id: 0042, id: 1.10, github: {number: 7}, github: {number: 8}, extra: {id: falsch, github: {number: 88}}'
      )
    )
    expect(new Set(found.ids)).toEqual(new Set(['0042', '1.10']))
    expect(new Set(found.numbers)).toEqual(new Set([7, 8]))
    expect(found.branch).toBeUndefined()
    expect(found.doubtful).toEqual([])
  })

  it('liest Fassung 1 aus head und number, auch neben einem fremden branch-Feld', () => {
    const text = flowHead('head: 0042, branch: falsch, number: 7, id: 1.10, extra: {head: falsch, number: 88}', 1)
    expect(readAll(text)).toEqual({ branch: '0042', cut: [], doubtful: [], numbers: [7], ids: ['1.10'] })
  })
})

const yamlRecord = (head: string) => `---\n${head}\n---\n\n# Alt\n`
const duplicateMap =
  '{schema_version: 3, title: Alt, title: Neu, branch: feature/csv, id: 1.10, github: {number: 7}, extra: {branch: falsch, id: falsch, github: {number: 88}}}'
const duplicateBlock = (branch: string) =>
  `schema_version: 3\ntitle: Alt\n${branch}\nid: 1.10\ngithub: {number: 7}\nextra: {branch: falsch, id: falsch, github: {number: 88}}\ntitle: Neu`

describe('geschlossener YAML-Kopf mit doppeltem Schlüssel und anderer Schreibweise', () => {
  it.each([
    ['Tag !!map', `!!map ${duplicateMap}`],
    ['Tag !!map auf eigener Zeile', `!!map\n${duplicateMap}`],
    ['Anker &root', `&root ${duplicateMap}`],
    ['Kommentar nach ...', `${duplicateMap}\n...\n# branch: falsch`],
    ['maskierter Blockschlüssel', duplicateBlock(String.raw`"br\x61nch": feature/csv`)],
    ['eingerückte Blockzuordnung', duplicateBlock('branch: feature/csv').replace(/^/gm, '  ')],
    ['expliziter Blockschlüssel', duplicateBlock('? branch\n: feature/csv')]
  ])('liest die direkten Felder bei %s', (_, head) => {
    expect(readAll(yamlRecord(head))).toEqual({
      branch: 'feature/csv',
      cut: [],
      doubtful: [],
      numbers: [7],
      ids: ['1.10']
    })
  })

  it('übernimmt aus einem verschachtelten Doppelschlüssel keinen Branch der Akte', () => {
    const head =
      '!!map {schema_version: 3, title: Alt, id: 1.10, github: {number: 7}, extra: {branch: falsch, branch: noch-falsch, id: falsch, github: {number: 88}}} # branch: kommentar'
    expect(readAll(yamlRecord(head))).toEqual({ branch: undefined, cut: [], doubtful: [], numbers: [7], ids: ['1.10'] })
  })

  it('verwendet auch vor einem echten zweiten YAML-Dokument keine Flusszuordnung als vollständigen Kopf', () => {
    const head = `${duplicateMap}\n...\n--- {branch: zweites, id: zweites, github: {number: 99}}`
    const text = yamlRecord(head)
    expect(wholeHead(text, readers)).not.toHaveProperty('data')
    expect(readAll(text)).toEqual({ branch: 'feature/csv', cut: [], doubtful: [], numbers: [7], ids: ['1.10'] })
  })
})

describe('Zugehörigkeit vor einem weiteren YAML-Dokument', () => {
  const second = '--- # zweites Dokument\nid: fremd\nbranch: other\ngithub:\n  number: 87'
  const own = { branch: 'feature/csv', cut: [], doubtful: [], numbers: [7], ids: ['1.10'] }
  it.each([
    ['doppelte Angabe', duplicateMap],
    ['nur ein Titel', duplicateMap.replace('title: Alt, ', '')]
  ])('wertet nur die direkten Angaben des ersten Dokuments aus (%s)', (_, head) => {
    const text = yamlRecord(head + '\n...\n' + second)
    expect(readAll(text)).toEqual(own)
  })

  it.each(['...\n', ''])('begrenzt auch die Ersatzsuche auf das erste Dokument (%j)', (end) => {
    const first = 'schema_version: 3\nid: 1.10\nbranch: feature/csv\ngithub:\n  number: 7\n}\n'
    expect(readAll(yamlRecord(first + end + second))).toEqual(own)
  })
})
