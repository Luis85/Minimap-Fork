/** E306: Erst eine passende Endezeile erlaubt eigene Abschnitte einer Beschreibung in der öffentlichen Fassung. */
import { expect, it } from 'vitest'
import { bodyText, readBody, withDescription } from '@src/shared/record-body'
import { countOf, ownSections } from './record-headings.testutil'

const initial = { description: 'Text', rest: ownSections }
const note = 'Noch nicht veröffentlichen'
const section = '## Kommentare zum Code\n\nAus dem PR'
const text = 'Text\n\n' + section

it('zeigt eine von Hand eingefügte Zeile auch bei wiederholter Übernahme nur lokal', () => {
  const first = bodyText(withDescription(initial, text))
  const edited = first.replace('Aus dem PR', 'Aus dem PR\n' + note)
  const read = readBody(edited)
  expect(read.description).toBe(text)
  expect(bodyText(withDescription(read, text))).toBe(edited)
  const changed = withDescription(read, 'Neu')
  expect(changed.description).toBe('Neu')
  expect(countOf(changed.rest, note)).toBe(1)
})

it.each(['## Mitarbeit am Projekt', '## Übergaben am Abend', '## Kommentare der Leser'])(
  'hält eine längere Überschrift ohne Herkunftsbeleg privat: %s',
  (heading) => {
    const local = heading + '\n\n' + note
    const before = readBody('Text\n\n' + local + '\n\n' + ownSections)
    expect(before.description).toBe('Text')
    const after = withDescription(before, 'Neu')
    expect(after.rest).toContain(local)
    expect(readBody(bodyText(after)).description).toBe('Neu')
  }
)

it('schützt bei unbekannter Herkunft einen identischen Abschnitt auch nach erneutem Einlesen', () => {
  const original = readBody(text + '\n\n' + ownSections)
  const same = withDescription(original, text)
  const saved = bodyText(same)
  expect(countOf(saved, 'Aus dem PR')).toBe(1)
  expect(readBody(saved).description).toBe(text)
  const changed = withDescription(readBody(saved), 'Neu')
  expect(changed.rest).toContain(section)
  expect(changed.rest).toContain(ownSections)
})
