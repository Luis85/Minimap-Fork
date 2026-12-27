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
