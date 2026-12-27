/** Die Prüfsummen im Spiegel sind an die Akte und ihren Pull Request gebunden (native-pull-requests/36). */
import { expect, it } from 'vitest'
import { bodyText, readBody } from '@src/shared/record-body'
import { syncedBody } from '@scripts/lib/pr-record.mjs'
import { countOf } from '../shared/record-headings.testutil'

const mirror = '## Kommentare auf GitHub'
const target = { id: 'hier', url: 'https://github.com/o/r/pull/7', number: 7 }
const origin = 'Text\n\n## Übergaben\n\n- Eigen'

function sync(text: string, lines: string[], source = target, body = 'Text') {
  const comments = lines.map((body) => ({ author: { login: 'kim' }, body, createdAt: '2026-12-22' }))
  const pr = { body, comments, url: source.url, number: source.number }
  return bodyText(syncedBody(readBody(text, undefined, source.id), pr, (rest) => rest))
}

it.each([
  ['Kennung', { ...target, id: 'andere' }],
  ['Projekt', { ...target, url: 'https://github.com/a/b/pull/7' }]
] as const)('bewahrt einen längeren Spiegel bei abweichendem Feld „%s“', (_kind, source) => {
  const copied = sync(origin, ['Kopie eins', 'Kopie zwei'], source).split(mirror)[1]!.trim()
  const real = sync(origin, ['Aktuell'])
  let text = real.replace(mirror, mirror + '\n\n' + copied)
  for (const lines of [['Aktuell'], ['Änderung'], [], [], ['Aktuell']]) {
    text = sync(text, lines)
    expect(countOf(text, copied)).toBe(1)
    expect(countOf(text, mirror)).toBe(1)
    expect(countOf(text, 'Aktuell')).toBe(lines.includes('Aktuell') ? 1 : 0)
    expect(countOf(text, 'Änderung')).toBe(lines.includes('Änderung') ? 1 : 0)
    expect(sync(text, lines)).toBe(text)
  }
})

it.each([{ initial: [] }, { initial: ['Start'] }])(
  'nutzt denselben lokalen Spiegel wieder, am Anfang $initial',
  ({ initial }) => {
    const note = mirror + '\n\n- Meine Zeile'
    const common = 'Text\n\n' + note
    let text = sync(common, initial)
    const steps: [string, string[]][] = [
      [common, ['Neu']],
      ['Andere', ['Geändert']],
      ['Anfang\n\n' + note, ['Wieder']],
      ['Andere', []],
      [common, []],
      ['Andere', ['Geändert']],
      ['Andere', []]
    ]
    for (const [body, lines] of steps) {
      text = sync(text, lines, target, body)
      expect(sync(text, lines, target, body)).toBe(text)
      expect(readBody(text, undefined, target.id).description).toBe(body)
      expect(countOf(text, '- Meine Zeile')).toBe(1)
      if (!body.includes(mirror)) expect(countOf(text, mirror)).toBe(1)
      for (const label of ['Start', 'Neu', 'Geändert', 'Wieder'])
        expect(countOf(text, label)).toBe(lines.includes(label) ? 1 : 0)
    }
  }
)

it('erneuert bei einem vorangestellten fremden Abschnitt nur den eigenen Spiegel', () => {
  const other = { ...target, id: 'andere', url: 'https://github.com/x/y/pull/7' }
  const copied = mirror + sync(origin, ['Kopie eins', 'Kopie zwei'], other).split(mirror)[1]!
  const real = sync(origin, ['Aktuell'])
  let text = real.replace(mirror, copied + '\n\n' + mirror)
  for (const lines of [['Aktuell'], ['Änderung'], [], [], ['Aktuell']]) {
    text = sync(text, lines)
    expect(countOf(text, copied)).toBe(1)
    expect(countOf(text, 'Aktuell')).toBe(lines.includes('Aktuell') ? 1 : 0)
    expect(countOf(text, 'Änderung')).toBe(lines.includes('Änderung') ? 1 : 0)
    expect(sync(text, lines)).toBe(text)
  }
})
