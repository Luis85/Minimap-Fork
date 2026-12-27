/** Die Regel für den Rumpf einer Akte (native-pull-requests/36) an Fällen, die von Hand oder durch Kopieren entstehen. */
import { describe, expect, it } from 'vitest'
import { appendUnder, bodyText, readBody, withDescription, withoutMirror } from '@src/shared/record-body'
import { countOf, describing, headings, ownSections } from './record-headings.testutil'

const fresh = { description: '', rest: '' }
const saved = (body: Parameters<typeof bodyText>[0]) => readBody(bodyText(body))

describe('withDescription', () => {
  it.each(headings)('erkennt dieselbe Beschreibung in einer Akte von früher ohne Endezeile: %s', (heading) => {
    const text = describing(heading, 'alt')
    const body = withDescription(readBody(`${text}\n\n${ownSections}`), text)
    expect(countOf(bodyText(body), 'alt danach')).toBe(1)
    expect(bodyText(body)).toContain(ownSections)
  })

  it('behält alles, wenn mehr als eine Stelle der Beschreibung von Hand geändert ist', () => {
    const text = bodyText(withDescription(fresh, describing('## Kommentare', 'alt')))
    const edited = text.replace('alt darunter', 'meins 1').replace('alt danach', 'alt danach\nmeins 2')
    const next = bodyText(withDescription(readBody(edited), 'Neu'))
    for (const line of ['Neu', 'meins 1', 'meins 2', 'alt danach']) expect(countOf(next, line)).toBe(1)
    expect(bodyText(withDescription(readBody(next), 'Neu'))).toBe(next)
  })

  it('nimmt eigenen Text aus einem Spiegel der Beschreibung nicht mit in den Spiegel der Akte', () => {
    const text = bodyText(withDescription(fresh, describing('## Kommentare auf GitHub', 'alt')))
    const { rest } = withDescription(readBody(text.replace('alt darunter\n', 'alt darunter\nmeins\n')), 'Neu')
    expect(withoutMirror(rest)).toContain('meins')
  })

  it('verträgt eine Beschreibung, in die jemand eine ganze Akte samt Endezeile kopiert hat', () => {
    const copied = bodyText({ ...withDescription(fresh, describing('## Kommentare', 'kopiert')), rest: ownSections })
    const once = bodyText(withDescription({ description: '', rest: '## Übergaben\n\n- eigen' }, copied))
    expect(bodyText(withDescription(readBody(once), copied))).toBe(once)
    expect(bodyText(withDescription(readBody(once), 'Neu'))).toBe('Neu\n\n## Übergaben\n\n- eigen')
  })

  it('liest viele Endezeilen und einen langen geänderten Teil schnell', () => {
    const ends = '<!-- minimap: Ende der Beschreibung 5-00000000 -->\n'.repeat(20_000)
    const start = performance.now()
    withDescription(readBody(`## Kommentare\n${'x\n'.repeat(30_000)}${ends}`), 'Neu')
    expect(performance.now() - start).toBeLessThan(3000)
  })
})

it('lässt einen Rumpf, wie er ist, und schreibt die Endezeile nur, wo sie nötig ist', () => {
  for (const text of [
    'Text\n\n## Kommentare',
    `Text\n\n${ownSections}`,
    `${describing('## Mitarbeit am Projekt', 'a')}`
  ])
    expect(bodyText(readBody(text))).toContain(text)
  expect(bodyText(withDescription(fresh, 'Text'))).toBe('Text\n\n## Kommentare')
  // Text ohne Überschrift unter der Beschreibung gehörte sonst zu ihr.
  expect(saved({ description: 'Text', rest: '- eigen' })).toMatchObject({ description: 'Text', rest: '- eigen' })
})

it('findet einen Abschnitt nur mit seinem genauen Namen und lässt andere Leerzeilen stehen', () => {
  const text = '## Mitarbeit am Projekt\n\n\n\na'
  expect(appendUnder(text, '## Mitarbeit', '- kim')).toBe(`${text}\n\n## Mitarbeit\n- kim`)
})

it('lässt beim Übernehmen einer bloßen Überschrift die eigenen Zeilen bei ihrer eigenen Überschrift', () => {
  const before = readBody(`Text\n\n${ownSections}`)
  const once = saved(withDescription(before, 'Text\n\n## Kommentare'))
  expect(once.description).toBe('Text\n\n## Kommentare')
  expect(once.rest).toBe(ownSections)
  expect(bodyText(withDescription(once, 'Geändert'))).toBe(`Geändert\n\n${ownSections}`)
})
