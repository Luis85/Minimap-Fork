/** Ein anfangs geteilter Abschnitt bleibt beim Verlängern und Kürzen unverändert (native-pull-requests/36). */
import { expect, it } from 'vitest'
import { bodyText, readBody, withDescription } from '@src/shared/record-body'
import { countOf, headings } from './record-headings.testutil'

const prefix = '# Titel\n\n`pr-a` · Stufe: design\n\n'
const read = (text: string) => readBody(prefix + text, 'Titel', 'pr-a')
const sync = (text: string, next: string) => bodyText(withDescription(read(text), next))
const own = '## Danach\n\n- Bleibt nur lokal'

function exercise(first: string, second: string, ending: string) {
  const both = first + ending + second
  const original = both + '\n\n' + own
  let text = original
  for (const next of [first, both, first, 'Kurz', both, 'Text']) {
    text = sync(text, next)
    expect(read(text).description).toBe(next)
    expect(sync(text, next)).toBe(text)
    for (const phrase of ['Teil eins', 'Teil zwei', own]) expect(countOf(text, phrase)).toBe(1)
    if (next === 'Kurz' || next === 'Text') expect(text).toBe(next + original.slice(4))
  }
}

it.each(headings)('bewahrt beim Teilen von „%s“ auch die ursprünglichen Umbrüche', (heading) => {
  const intro = 'Text\n\n' + heading + '\n\n'
  for (const ending of ['\n', '\n\n', '\n\n\n', '\n \t\n', '  \n', '\t\n']) {
    exercise(intro + '- Teil eins', '- Teil zwei', ending)
    exercise(intro + 'Teil eins', '   Teil zwei', ending)
    exercise(intro + 'Teil eins', '## Teil zwei', ending)
  }
})

it('erkennt ATX-Abschnitte mit bis zu drei Leerzeichen, auch mit Tabulator hinter den Rauten', () => {
  for (const heading of headings) {
    for (const spaces of [1, 2, 3]) {
      const section = ' '.repeat(spaces) + heading.replace('## ', '##\t') + ' ##\n\n  Privat'
      expect(read('Text\n\n' + section)).toMatchObject({ description: 'Text', rest: section })
      const description = 'Text\n\n' + section
      const once = sync('Text\n\n' + own, description)
      expect(read(once).description).toBe(description)
      expect(sync(once, description)).toBe(once)
    }
    const code = 'Text\n\n    ' + heading + '\n    Beispiel'
    expect(read(code).description).toBe(code)
  }
})

it('unterscheidet zwei eigene Spiegelüberschriften auch nach dem Teilen der ersten', () => {
  const first = 'Text\n\n## Kommentare auf GitHub\n\nPrivat'
  for (const between of ['', '## Übergaben\n\nNotiz\n\n']) {
    const original = first + '\n\n' + between + '## Kommentare auf GitHub\n\nZusatz'
    expect(sync(sync(original, first), 'Neu')).toBe('Neu' + original.slice(4))
  }
})

it('erhält den Einzug der ersten Zeile auch bei einer Beschreibung ohne Vorwort', () => {
  const section = '  ## Kommentare auf GitHub\n\n  Notiz'
  const original = 'Text\n\n' + section
  const saved = sync(original, section)
  expect(read(saved).description).toBe(section)
  expect(countOf(saved, '  Notiz')).toBe(1)
  expect(sync(saved, 'Text')).toBe(original)
  const code = '    ## Kommentare\n    Beispiel'
  expect(read(code).description).toBe(code)
})
