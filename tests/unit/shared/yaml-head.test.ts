import { describe, expect, it } from 'vitest'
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
    ['eine Liste als Schlüssel', '? [a]\n: 1'],
    ['ein Schlüssel tief in einer Liste', 'x: [1, {y: {{a}: 1}}]'],
    ['ein Verweis', 'x: &a 1\ny: *a'],
    ['Zusammenführen mit <<', '!!merge <<: {a: 1}']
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

  // 512.000 Zeichen darf eine DESIGN.md haben, die höchste Grenze eines Lesers. Gemessen sind höchstens rund vier Sekunden.
  it.each([
    ['verschachtelte Schlüssel', pairs(255_000)],
    ['viele Schlüssel', keys(47_000)],
    ['schließende Klammern', `x: ${']'.repeat(511_000)}`]
  ])(
    'bleibt auch mit der höchsten Grenze eines Lesers bei wenigen Sekunden: %s',
    (_, yaml) => {
      const start = performance.now()
      readYamlHead(yaml, { ignore: 'warnings', maxLength: 512_000 })
      expect(performance.now() - start).toBeLessThan(15_000)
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
