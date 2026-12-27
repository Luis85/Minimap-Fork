/** E306: Bei einer verlinkten Abschnittsüberschrift zählt der angezeigte Text. */
import { expect, it } from 'vitest'
import { bodyText, MIRROR, readBody, recordLayout, withDescription } from '@src/shared/record-body'

const url = 'https://github.com/o/r/pull/42'
const label = 'Kommentare auf GitHub'

it('erkennt verlinkte Spiegel im eigenen Text und bewahrt dieselbe Überschrift in der Beschreibung', () => {
  for (const section of [
    '## [Kommentare auf GitHub]\n\nPrivat\n\n[Kommentare auf GitHub]:\n  ' + url,
    '## [Kommentare auf GitHub]\n\nPrivat\n\n[Kommentare auf\nGitHub]:\n  ' + url,
    '## [Kommentare auf GitHub][]\n\n[Kommentare auf GitHub]:\n\t<' + url + '>',
    '[Kommentare auf GitHub]\n---\n\n  [KOMMENTARE  AUF GITHUB]:  \n  ' + url,
    '## [Kommentare auf GitHub](' + url + ' "Review (noch offen")',
    "## [Kommentare auf GitHub](#hier 'Titel ) und (')",
    '## [Kommentare auf GitHub](#hier "Text \\"(offen")',
    '## [Kommentare auf GitHub](<a(b> "Titel")',
    '## [Kommentare auf GitHub](a\\(b)',
    '## [Kommentare](a(b(c))) auf GitHub',
    '## <a id="notes"></a>Kommentare auf GitHub'
  ]) {
    const rest = section + '\n\nNur lokal'
    const body = readBody('Export\n\n' + rest)
    expect(body, section).toMatchObject({ description: 'Export', rest })
    expect(recordLayout(rest).sections[0]?.name, section).toBe(MIRROR)
    const description = 'Text\n\n' + section + '\n\nVom Anbieter'
    const saved = bodyText(withDescription(body, description))
    const next = readBody(saved)
    expect(next, section).toMatchObject({ description, rest })
    expect(bodyText(withDescription(next, description)), section).toBe(saved)
    expect(bodyText(withDescription(next, 'Neu')), section).toBe('Neu\n\n' + rest)
  }
})

it('wertet Code, lose Klammern und Linkziele nicht als verlinkte Abschnittsnamen', () => {
  const title = '## [' + label + ']'
  for (const example of [
    title,
    title + '\n\n[' + label + ']:\n\n  ' + url,
    title + '\n\n[Kommentare auf\n\nGitHub]: ' + url,
    title + '\n\n[' + label + ']:\n## Text',
    title + '\n\n~~~\n[' + label + ']:\n  ' + url + '\n~~~',
    title + '\n\n    [' + label + ']: ' + url,
    title + '(kein Abschluss',
    '## [Text](#ziel "' + label + '")',
    '## [Beginn](#hier) ' + title,
    '## [Text](<' + url + '>) ' + title
  ]) {
    expect(readBody(example + '\n\n## Übergaben').description, example).toBe(example)
  }
})

it('hält eine bereits lokale Überschrift auch mit unklarem Linktitel privat', () => {
  const rest = '## [Kommentare auf GitHub](#hier "kein Abschluss)\n\nPrivat'
  expect(readBody('Text\n\n' + rest)).toMatchObject({ description: 'Text', rest })
})

it('erkennt einen definierten Verweis auch vor einer offenen Klammer', () => {
  const rest = '## [Kommentare auf GitHub](intern\n\nPrivat\n\n[Kommentare auf GitHub]: #ziel'
  expect(readBody('Text\n\n' + rest)).toMatchObject({ description: 'Text', rest })
})

it.each([
  ['Liste', '- [' + label + ']: ' + url],
  ['Nummer', '1. [' + label + ']: ' + url],
  ['Zitat', '> [' + label + ']: ' + url],
  ['Liste im Zitat', '> - [' + label + ']: ' + url]
])('berücksichtigt beim Lesen auch die Verweisdefinition in %s', (_kind, definition) => {
  const rest = '## [' + label + ']\n\nNur intern\n\n' + definition
  expect(readBody('Text\n\n' + rest)).toMatchObject({ description: 'Text', rest })
})

it('erkennt einen verlinkten eigenen Abschnitt mit eckigen Klammern im Text', () => {
  const rest = '## [Kommentare auf GitHub [#42]](' + url + ')\n\nNur intern'
  expect(readBody('Text\n\n' + rest)).toMatchObject({ description: 'Text', rest })
})
