import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { readProfile } from '@src/shared/agent-profiles/read'
import { withFields } from '@src/shared/environment-file/edit'
import { readEnvironmentText } from '@src/shared/environment-file/read'
import { parseRecord } from '@src/shared/pull-request-record'
import { readYamlHead } from '@src/shared/yaml-head'

// Ein Kopf aus einem fremden Klon darf den Leser nicht aufhalten. Gemessen sind höchstens wenige hundert Millisekunden;
// die Grenze ist weit, damit ein ausgelasteter Rechner nicht flackert.
const SOON = 5000
const within = <T>(read: () => T): T => {
  const start = performance.now()
  const result = read()
  expect(performance.now() - start).toBeLessThan(SOON)
  return result
}
const record = (more: string): string =>
  `---\nschema_version: 3\nid: pr-x\ntitle: Titel\n${more}\n---\n# Titel\n\nText\n`
const profile = (more: string): string => `---\nschema_version: 1\nid: x\nname: Prüfung\n${more}\n---\nText`
const pairs = (count: number): string => `x: ${'{'.repeat(count)}${'}'.repeat(count)}`
const keys = (count: number): string => Array.from({ length: count }, (_, index) => `s${index}: 1`).join('\n')
const flatKeys = (count: number): string => Array.from({ length: count }, (_, index) => `{s${index}}: 1`).join(',')

describe('Sammlungen als Schlüssel', () => {
  it('eine Akte mit 1.000 offenen Klammern ist sofort abgelehnt', () => {
    expect(within(() => parseRecord(record(`x: ${'{'.repeat(1000)}`)))).toBeUndefined()
  })

  it('ein Profil mit 700 verschachtelten Paaren ist sofort abgelehnt', () => {
    expect(within(() => readProfile(profile(pairs(700))))).toEqual({ reason: 'invalid-frontmatter' })
  })

  it('ENVIRONMENT.md mit 700 verschachtelten Paaren ist sofort unlesbar und wird nicht geschrieben', () => {
    const text = `---\n${pairs(700)}\n---\n`
    expect(within(() => readEnvironmentText(text))).toEqual({ kind: 'problem', problem: 'unreadable' })
    const fields = { name: 'x', docs: {}, backlog: null, whiteboards: null, setup: [] }
    expect(within(() => withFields(text, fields))).toBeUndefined()
  })
})

describe('readYamlHead', () => {
  it.each([
    ['eine Liste in einer Liste als Schlüssel', '? [[a]]\n: 1'],
    ['ein verschachtelter Schlüssel tief in einer Liste', 'x: [1, {y: {{a: {b}}: 1}}]'],
    ['ein verschachtelter Schlüssel in einem Schlüssel', 'x: {{{a}}}'],
    ['ein Verweis in einem Schlüssel', 'x: &a 1\ny: {{b: *a}}'],
    ['ein Verweis', 'x: &a 1\ny: *a'],
    ['Zusammenführen mit <<', '!!merge <<: {a: 1}'],
    ['ein Tag in einem Schlüssel', 'x: {[!!str a]}'],
    ['ein Tag am Wert in einem Schlüssel', 'x: {{a: !b c}}'],
    ['ein Tag an einem Schlüssel aus einer Sammlung', 'x: {!!seq [a]}'],
    ['ein Anker in einem Schlüssel', 'x: {[&a b]}'],
    ['ein Anker an einem Schlüssel aus einer Sammlung', 'x: {&a [b]}'],
    ['%TAG', '%TAG !i! x\n---\na: 1'],
    ['%TAG ohne ---', '%TAG !i! x\na: 1'],
    ['%TAG nach einem BOM', '\uFEFF%TAG !i! x\n---\na: 1'],
    ['%TAG nach Kommentar und Leerzeile', '# k\n\n%TAG !i! x\n---\na: 1'],
    ['%TAG nach ...', 'a: 1\n...\n%TAG !i! x\n---\nb: 1'],
    ['%YAML mit CRLF', '%YAML 1.1\r\n---\r\na: 1'],
    ['eine unbekannte Direktive', '%X\n---\na: 1']
  ])('lehnt ab, auch wenn der Leser Fehler übergeht: %s', (_, yaml) => {
    expect(readYamlHead(yaml, { ignore: 'errors' })).toBeUndefined()
  })

  it.each([
    ['doppelte Schlüssel', 'a: 1\na: 2', [false, false, true]],
    ['ein Fehler', 'a: 1\nb: [2', [false, false, true]],
    ['ein unbekannter Tag', 'a: !x 1', [false, true, true]],
    ['gleiche Schlüssel in verschiedenen Abschnitten', 'a: {b: 1}\nc: {b: 1}', [true, true, true]]
  ])('liest je nachdem, was der Leser übergeht: %s', (_, yaml, expected) => {
    const options = [{}, { ignore: 'warnings' }, { ignore: 'errors' }] as const
    expect(options.map((option) => readYamlHead(yaml, option) !== undefined)).toEqual(expected)
  })

  // `{{path}}` ist in YAML ein Abschnitt mit einem Abschnitt als Schlüssel; `yaml` macht aus ihm Text.
  it.each([
    ['argument-hint: {{path}}', { 'argument-hint': { '{ path }': null } }],
    ['name: {{ name }}', { name: { '{ name }': null } }],
    ['x: [{{a}}, {{a}}]', { x: [{ '{ a }': null }, { '{ a }': null }] }],
    ['x: &x 1\ny: {{a}}', { x: 1, y: { '{ a }': null } }],
    ['? [a, 1]\n: 2', { '[ a, 1 ]': 2 }]
  ])('liest einen flachen Platzhalter wie `parse`: %s', (yaml, expected) => {
    for (const ignore of [undefined, 'warnings', 'errors'] as const) {
      expect(readYamlHead(yaml, ignore && { ignore })?.data).toEqual(expected)
    }
    expect(parse(yaml, { maxAliasCount: 0 })).toEqual(expected)
  })

  it.each([
    ['ein Blockskalar', 'a: |\n  %TAG !i! x\n  y', { a: '%TAG !i! x\ny\n' }],
    ['ein Wert in Anführungszeichen', 'a: "%TAG !i! x"', { a: '%TAG !i! x' }],
    ['ein umbrochener Wert', 'a: x\n  %y', { a: 'x %y' }],
    ['eine Zeile nach ---', '---\n%y: 1', undefined]
  ])('hält % außerhalb einer Direktive für Text: %s', (_, yaml, expected) => {
    expect(readYamlHead(yaml)?.data).toEqual(expected)
  })

  it('liest eine Zeile mit % im Kopf, die nur ein Fehler ist, wenn der Leser Fehler übergeht', () => {
    expect(readYamlHead('a: 1\n%y', { ignore: 'errors' })?.data).toMatchObject({ a: 1 })
  })

  // Der Aufwand lag im Umwandeln: `!!omap` suchte doppelte Schlüssel in allen vorigen, `!!binary` wurde als Schlüssel
  // wieder zu Text. Geprüft ist, dass beides ausbleibt, nicht die Zeit.
  it.each([
    ['!!omap', 'x: !!omap [a: 1, b: 2]', { x: [{ a: 1 }, { b: 2 }] }],
    ['!!omap mit doppelten Schlüsseln', 'x: !!omap [a: 1, a: 2]', { x: [{ a: 1 }, { a: 2 }] }],
    ['!!pairs', 'x: !!pairs [a: 1]', { x: [{ a: 1 }] }],
    ['!!set', 'x: !!set {a, b}', { x: { a: null, b: null } }],
    ['!!binary', 'x: !!binary YQ==', { x: 'YQ==' }],
    ['!!binary als Schlüssel', '!!binary YQ==: 1', { 'YQ==': 1 }],
    ['!!timestamp', 'x: !!timestamp 2026-12-25', { x: '2026-12-25' }]
  ])('behandelt %s wie einen unbekannten Tag', (_, yaml, expected) => {
    expect(readYamlHead(yaml)).toBeUndefined()
    expect(readYamlHead(yaml, { ignore: 'warnings' })?.data).toStrictEqual(expected)
  })

  it('lehnt viele %TAG und Tags in einem Schlüssel in jedem Leser ab', () => {
    const tags = Array.from({ length: 500 }, (_, index) => `%TAG !${index}! x`).join('\n')
    const yaml = `${tags}\n--- #\nschema_version: 3\nid: pr-x\ntitle: Titel\nx: {[${'!!str a,'.repeat(500)}]}`
    const text = `---\n${yaml}\n---\n# Titel\n`
    expect(parseRecord(text)).toBeUndefined()
    expect(readProfile(text)).toEqual({ reason: 'invalid-frontmatter' })
    expect(readEnvironmentText(text)).toEqual({ kind: 'problem', problem: 'unreadable' })
  })

  it('lehnt viele flache Schlüssel neben vielen Ankern ab, aber nicht wenige', () => {
    const head = (count: number): string => `x: [${'&a ,'.repeat(count)}${'{[]},'.repeat(count)}]`
    expect(readYamlHead(head(100))).toBeDefined()
    expect(readYamlHead(head(1001))).toBeUndefined()
  })

  it.each(['{a}: 1\nb: 1\nb: 2', 'x: {{a: 1, a: 2}}'])(
    'erkennt doppelte Schlüssel neben und in Sammlungen: %s',
    (yaml) => {
      expect(readYamlHead(yaml)).toBeUndefined()
      expect(readYamlHead(yaml, { ignore: 'errors' })).toBeDefined()
    }
  )

  it('nimmt bei doppelten Schlüsseln den letzten, wenn der Leser Fehler übergeht', () => {
    expect(readYamlHead('a: 1\na: 2', { ignore: 'errors' })?.data).toEqual({ a: 2 })
  })

  it('liest einen Kopf bis 65.536 Zeichen, darüber nicht', () => {
    const filled = (size: number): string => `a: ${'x'.repeat(size - 3)}`
    expect(readYamlHead(filled(65_536))).toBeDefined()
    expect(readYamlHead(filled(65_537))).toBeUndefined()
  })

  it.each([
    ['viele Schlüssel', keys(6000)],
    ['offene geschweifte Klammern', `x: ${'{'.repeat(65_000)}`],
    ['offene eckige Klammern', `x: ${'['.repeat(65_000)}`],
    ['schließende Klammern', `x: ${']'.repeat(65_000)}`],
    ['Listen in Listen', '- '.repeat(32_000)],
    ['Schlüssel mit ?', '? '.repeat(32_000)]
  ])('ist auch knapp unter der Grenze schnell fertig: %s', (_, yaml) => {
    expect(yaml.length).toBeLessThan(65_536)
    within(() => readYamlHead(yaml, { ignore: 'errors' }))
  })

  // 512.000 Zeichen darf eine DESIGN.md haben, die höchste Grenze eines Lesers. Gemessen sind höchstens rund
  // fünf Sekunden. Was mit Ankern wuchs, schützt nicht die Zeit, sondern die Ablehnung oder das Lesen als Text.
  it.each([
    ['verschachtelte Schlüssel', pairs(255_000), false],
    ['viele Schlüssel', keys(47_000), true],
    ['schließende Klammern', `x: ${']'.repeat(511_000)}`, false],
    ['viele flache Schlüssel in einer Liste', `x: [${'{{a}},'.repeat(85_000)}]`, true],
    ['viele flache Schlüssel in einem Abschnitt', `x: {${flatKeys(38_000)}}`, true],
    ['ein flacher Schlüssel mit vielen Werten', `x: {[${'a,'.repeat(255_000)}]}`, true],
    ['flache Schlüssel und viele Anker', `x: [${'&a ,'.repeat(64_000)}${'{[]},'.repeat(51_000)}]`, false],
    ['Daten als Schlüssel und viele Anker', `x: [${'&a ,'.repeat(64_000)}${'{!!binary a},'.repeat(19_000)}]`, true]
  ])(
    'bleibt auch mit der höchsten Grenze eines Lesers bei wenigen Sekunden: %s',
    (_, yaml, read) => {
      const start = performance.now()
      const head = readYamlHead(yaml, { ignore: 'warnings', maxLength: 512_000 })
      expect(performance.now() - start).toBeLessThan(15_000)
      expect(head !== undefined).toBe(read)
    },
    30_000
  )

  it('lehnt 20.000 und 40.000 Schlüssel an der Größe ab', () => {
    expect(within(() => [20_000, 40_000].map((count) => parseRecord(record(keys(count)))))).toEqual([
      undefined,
      undefined
    ])
  })
})
