import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { removeField, setField } from '@src/shared/workflow/head'
import { splitHead } from '@src/shared/frontmatter'

/** Felder im Kopf setzen und entfernen, in jeder Form, die YAML erlaubt (workflow-board/92). */

type Data = Record<string, unknown>
const file = (head: string): string => `---\n${head}\n---\n\n# T\n\nstage: im Text\n`
/** Was ein YAML-Leser im Kopf liest, mit dem Umbruch vor der Schlusslinie. */
const dataOf = (text: unknown): Data => (parse(`${splitHead(String(text))!.yaml}\n`) ?? {}) as Data
const without = (data: Data, key: string): Data =>
  Object.fromEntries(Object.entries(data).filter(([name]) => name !== key))

/** Je Form der Eintrag des Felds `stage`, im Kopf ohne Klammern. */
const entries: Record<string, string> = {
  'Blocktext |': 'stage: |\n  eins\n  zwei',
  'Blocktext |- mit Leerzeile': 'stage: |-\n  eins\n\n  zwei',
  'Blocktext |+ mit Leerzeilen': 'stage: |+\n  eins\n\n',
  'Blocktext >': 'stage: >\n  eins\n  zwei',
  'Blocktext >-': 'stage: >-\n  ready',
  'Blocktext >+ mit Kommentar': 'stage: >+ # K\n  ready\n',
  'umbrochen ohne Anführungszeichen': 'stage: eins\n  zwei\n\n  drei',
  'umbrochen in "…"': 'stage: "eins\n  zwei"',
  "umbrochen in '…'": "stage: 'eins\n\n  zwei'",
  'Liste in [ … ] über mehrere Zeilen': 'stage: [\n  a, # K\n  "b"\n]',
  'Liste mit nicht eingerückter Klammer': 'stage: [a,\n  b\n  ]',
  'Liste mit Kommentarzeile': 'stage:\n  - a\n  # K\n  - b',
  'Liste mit nicht eingerücktem Kommentar': 'stage:\n- a\n# K\n- b',
  'Liste mit Leerzeile': 'stage:\n  - a\n\n  - b',
  'Liste mit Kommentar am Eintrag': 'stage:\n  - a # K\n  - b',
  Abschnitt: 'stage:\n  x: 1\n  y: 2',
  'Name in "…"': '"stage": ready',
  "Name in '…'": "'stage': ready",
  'Wert in der Zeile darunter': 'stage:\n  ready',
  'mit Kommentar': 'stage: ready # warum',
  einfach: 'stage: ready'
}
const others = ['eigen: |\n  bleibt\n  hier', 'title: A # Titel', 'liste: [\n  1,\n  2\n]']

/** Alle Köpfe: jede Form an erster, mittlerer und letzter Stelle, auch ganz eingerückt; dazu Köpfe in Klammern. */
const heads: [string, string][] = [
  ...Object.entries(entries).flatMap(([name, entry]): [string, string][] => {
    const [a, b, c] = others as [string, string, string]
    return [
      [`${name}, zuerst`, [entry, a, b].join('\n')],
      [`${name}, mitten`, [b, entry, '# davor', '', c].join('\n')],
      [`${name}, zuletzt`, [a, c, entry].join('\n')],
      [`${name}, eingerückt`, [b, entry, a].join('\n').replace(/^(?!$)/gm, '  ')]
    ]
  }),
  ['Klammern, eine Zeile, zuerst', '{ stage: ready, title: A }'],
  ['Klammern, eine Zeile, mitten', '{title: A, stage: "a, b", eigen: [1, 2]}'],
  ['Klammern, eine Zeile, zuletzt', '{ title: A, stage: [a, "b # c"] }'],
  ['Klammern, nur das Feld', '{ stage: ready }'],
  ['Klammern, JSON', '{"title":"A","stage":"x","eigen":{"a":1}}'],
  ['Klammern, eingerückt, zuerst', '{\n  stage: ready, # K\n  # eigen\n  title: A\n}'],
  ['Klammern, eingerückt, mitten', '{\n  title: A,\n  stage: [\n    a\n  ],\n  eigen: 1,\n}'],
  ['Klammern, eingerückt, zuletzt', '{\n  title: A, # K\n  stage: ready\n}'],
  ['Klammern, nicht eingerückt, zuerst', '{\nstage: ready,\ntitle: A\n}'],
  ['Klammern, nicht eingerückt, mitten', '{\ntitle: A,\nstage: ready,\neigen: 1\n}'],
  ['Klammern, nicht eingerückt, zuletzt', '{\ntitle: A,\nstage: ready\n}']
]

describe('Ein Feld in jeder Kopfform', () => {
  const values = { 'ein Wort': 'build', 'eine Liste': ['x', 'y: z'], 'Text mit Umbruch': 'a\nb # c' } as const

  it.each(heads)('setzt nur dieses Feld: %s', (_name, head) => {
    const text = file(head)
    for (const value of Object.values(values)) {
      const written = setField(text, 'stage', value)
      expect(typeof written).toBe('string')
      expect(dataOf(written)).toEqual({ ...dataOf(text), stage: value })
      expect(String(written).endsWith('\n---\n\n# T\n\nstage: im Text\n')).toBe(true)
    }
  })

  it.each(heads)('entfernt nur dieses Feld: %s', (_name, head) => {
    const text = file(head)
    const written = removeField(text, 'stage')
    expect(typeof written).toBe('string')
    const rest = without(dataOf(text), 'stage')
    if (Object.keys(rest).length) expect(dataOf(written)).toEqual(rest)
    // Bleibt keins übrig, entfällt der Kopf.
    else expect(written).toBe('# T\n\nstage: im Text\n')
  })

  it.each(heads)('legt ein fehlendes Feld an und lässt eines, das fehlt, beim Entfernen: %s', (_name, head) => {
    const text = file(head)
    const written = setField(text, 'epic', 'farm', { quoted: true })
    expect(dataOf(written)).toEqual({ ...dataOf(text), epic: 'farm' })
    expect(written).toContain('epic: "farm"')
    expect(removeField(text, 'epic')).toBe(text)
  })
})

describe('Was außerhalb des Felds steht, bleibt bytegleich', () => {
  const lines = (eol: string) => (text: string) => text.replaceAll('\n', eol)
  it.each([
    ['LF', (text: string) => text],
    ['CRLF', lines('\r\n')],
    ['LF mit BOM', (text: string) => `\uFEFF${text}`],
    ['CRLF mit BOM', (text: string) => `\uFEFF${lines('\r\n')(text)}`],
    // Nur der Kopf hat CRLF; der Text darunter bleibt trotzdem auf LF.
    ['gemischt', (text: string) => text.replace(/[\s\S]*?\n---\n/, lines('\r\n'))]
  ])('%s', (_name, form) => {
    const head = (stage: string): string =>
      form(file(`# oben\ntitle:   A # Titel\n\n${stage}# danach\n\neigen: |\n  x\n\n  y\n# unten`))
    const block = 'stage: >-\n  ready\n  oder\n'
    expect(setField(head(block), 'stage', 'build')).toBe(head('stage: build\n'))
    expect(removeField(head(block), 'stage')).toBe(head(''))
    expect(setField(form(file('title: A\neigen: >-\n  x')), 'stage', 'build')).toBe(
      form(file('title: A\neigen: >-\n  x\nstage: build'))
    )
  })

  it.each([
    ['{ title: A, stage: x, b: 1 }', '{ title: A, stage: build, b: 1 }', '{ title: A, b: 1 }'],
    ['{ title: A, stage: x } # K', '{ title: A, stage: build } # K', '{ title: A } # K'],
    ['{ stage: x, title: A }', '{ stage: build, title: A }', '{ title: A }'],
    [
      '{\n  title: A,\n  stage: x, # K\n  # L\n  b: 1\n}',
      '{\n  title: A,\n  stage: build, # K\n  # L\n  b: 1\n}',
      '{\n  title: A,\n  # L\n  b: 1\n}'
    ]
  ])('in Klammern: %s', (head, set, removed) => {
    expect(setField(file(head), 'stage', 'build')).toBe(file(set))
    expect(removeField(file(head), 'stage')).toBe(file(removed))
  })
})

describe('Was sich nicht sicher ändern lässt, lehnt der Schreiber ab', () => {
  it.each([
    ['ungültiges YAML in Klammern', '{ title: A, stage: x'],
    ['ein Verweis', 'a: &x\n  b: 1\nstage: *x'],
    ['doppelte Namen in Klammern', '{ stage: a, stage: b }'],
    ['eine Liste statt Feldern', '- stage\n- b'],
    ['mehrere Dokumente', 'title: >-\n  A\n...\nstage: b']
  ])('%s', (_name, head) => {
    expect(setField(file(head), 'stage', 'build')).toEqual({ reason: 'head' })
    expect(removeField(file(head), 'stage')).toEqual({ reason: 'head' })
  })
})
