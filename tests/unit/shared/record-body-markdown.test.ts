/** E306: Nur echte Überschriften und Marken grenzen Beschreibung und lokale Abschnitte ab. */
import { expect, it } from 'vitest'
import {
  appendUnder,
  bodyHeading,
  bodyText,
  readBody,
  recordLayout,
  withDescription,
  withoutMirror
} from '@src/shared/record-body'

const label = '`hier` · Stufe: design'
const intro = '# Titel\n\n' + label + '\n\n'
const read = (text: string) => readBody(text, 'Titel', 'hier')
const note = 'Nur lokal'
const mirror = 'Kommentare auf GitHub\n---------------------'

it.each(['# Eigen', 'Eigen\n=====', '   # Eigen #'])(
  'bewahrt nach einem Codebeispiel die erste Überschrift „%s“',
  (title) => {
    const example = 'Vorbemerkung\n\n  ````sh\n# Beispiel\n```\n' + label + '\n## Kommentare\n   ````` \n'
    const first = example + '\n' + title
    for (const id of ['', label + '\n\n']) {
      const body = read(first + '\n\n' + id + 'Alt\n\n## Kommentare')
      expect(body.description).toBe('Alt')
      expect(bodyHeading(body, 'Neu')).toBe(first)
    }
  }
)

it('ändert nur den Titel einer unterstrichenen Überschrift, auch bei einer Raute im Beispiel davor', () => {
  const first = '~~~bash\n# Titel\n~~~\n\n  Titel  \n  ====='
  expect(bodyHeading(read(first + '\n\nText'), 'Neu')).toBe(first.replace('  Titel  ', '  Neu  '))
})

it.each([
  mirror,
  '## **Kommentare auf GitHub**',
  '## Kommentare\u00a0auf GitHub',
  ' ##\u2003__Übergaben__',
  '  **Mitarbeit**\n---'
])('hält den Abschnitt „%s“ lokal und zeigt dieselbe Überschrift aus der Beschreibung', (section) => {
  const own = section + '\n\n' + note
  const body = read(intro + 'Alt\n\n' + own)
  expect(body).toMatchObject({ description: 'Alt', rest: own })
  for (const fence of ['', '```']) {
    const description = 'Anfang\n' + fence + '\n' + section + '\n\nÖffentlich'
    const next = bodyText(withDescription(body, description))
    const saved = read(intro + next)
    expect(saved).toMatchObject({ description, rest: own })
    expect(bodyText(withDescription(saved, description))).toBe(next)
    expect(bodyText(withDescription(saved, 'Neu'))).toBe('Neu\n\n' + own)
  }
})

it('liest Beispiele für eine ganze Akte mit ihren Marken nur als Code', () => {
  const marked = bodyText(withDescription(read(intro + 'Alt'), 'Text\n\n## Kommentare\n\nNotiz'))
  const example = '~~~md\n' + intro + marked + '\n~~~~'
  expect(read(intro + example + '\n\n' + mirror)).toMatchObject({ description: example, rest: mirror })
  const local = '## Übergaben\n\n' + example
  expect(withoutMirror(local + '\n\n' + mirror + '\n\nKommentar')).toBe(local)
  expect(appendUnder(local, '## Kommentare', note)).toBe(local + '\n\n## Kommentare\n' + note)
})

it('trennt eine Beschreibung mit offenem Codeblock auch vor einem lokalen Codebeispiel', () => {
  const local = '## Kommentare\n\n' + note + '\n\n```\n# Beispiel\n```'
  const text = 'Offen\n\n```sh\n# Beispiel'
  const saved = bodyText(withDescription(read(intro + 'Alt\n\n' + local), text))
  const body = read(intro + saved)
  expect(body).toMatchObject({ description: text, rest: local })
  expect(bodyText(withDescription(body, 'Neu'))).toBe('Neu\n\n' + local)
})

it.each(['```', '~~~', '`````'])('hält ein erst später ergänztes Beispiel bei offenem Block %s lokal', (fence) => {
  const local = '## Kommentare auf GitHub\n\n' + note
  const text = 'Offen\n\n' + fence + 'sh\n# Beispiel'
  const first = bodyText(withDescription(read(intro + 'Alt\n\n' + local), text))
  const extra = '\n\n' + fence + 'log\nEigene Information\n' + fence
  const saved = read(intro + first + extra)
  expect(saved).toMatchObject({ description: text, rest: local + extra })
  expect(bodyText(withDescription(saved, text))).toBe(first + extra)
  expect(bodyText(withDescription(saved, 'Neu'))).toBe('Neu\n\n' + local + extra)
})

it('ignoriert kopierte Endezeilen im Code auch bei einer geänderten Beschreibung', () => {
  const shared = 'Text\n\n## Kommentare\n\nÖffentlich'
  const first = bodyText(withDescription(read(intro + 'Alt\n\n## Übergaben\n\n' + note), shared))
  const end = first.split('\n').find((line) => line.startsWith('<!-- minimap: Ende'))!
  const example = '```md\n' + (end + '\n').repeat(200) + '```'
  const changed = first.replace('Öffentlich', 'Öffentlich\nEinschub') + '\n\n' + example
  const body = read(intro + changed)
  expect(body.description).toBe(shared)
  expect(body.rest).toContain(example)
  const next = bodyText(withDescription(body, 'Neu'))
  expect(next).toContain('Einschub')
  expect(next).toContain(note)
  expect(next).toContain(example)
})

it.each([' # **Titel** ##', '  __Titel__\n  ====='])('bewahrt die Formatierung beim Umbenennen von „%s“', (first) => {
  expect(bodyHeading(read(first + '\n\nText'), 'Neu')).toBe(first.replace('Titel', 'Neu'))
})

it('trennt das Beispiel im Listenpunkt vom späteren Protokoll im privaten Spiegel', () => {
  const local = '## Kommentare auf GitHub\n\nPrivat\n\n~~~log\nEigene Information\n~~~'
  for (const example of [
    '- ~~~md\n  ## Kommentare\n  ~~~',
    '+ ~~~\n  ~~~',
    '1) ~~~sh\n   echo Beispiel\n   ~~~~',
    '- Aufruf\n\n    ~~~\n  ~~~',
    '- Aufruf\n\n  ~~~\n    ~~~',
    '- Aufruf\n\n  ~~~md\n  Text',
    '- ~~~md\n  Text\n- ~~~md\n  Text\n  ~~~',
    '- ~~~md\n  Text',
    '1. Liste\n   * ~~~md\n     Text\n     ~~~'
  ]) {
    const description = 'Export\n\n' + example
    const body = read(intro + description + '\n\n' + local)
    expect(body, example).toMatchObject({ description, rest: local })
    expect(bodyText(withDescription(body, 'Neu')), example).toBe('Neu\n\n' + local)
  }
})

it('erkennt den Namen bei verlinkten Überschriften und erhält die ursprünglichen Zeilen', () => {
  for (const section of [
    '## [Kommentare auf GitHub](https://github.com/o/r/pull/42)',
    '## **[Kommentare](https://example.org/a_(b) "Übersicht") auf GitHub** ##',
    'Kommentare [auf GitHub](#hier)\n---',
    '## [Kommentare auf GitHub]\n\n[Kommentare auf GitHub]: https://github.com/o/r/pull/42',
    '## [Kommentare auf GitHub][gh]\n\n[gh]: https://github.com/o/r/pull/42'
  ]) {
    const local = section + '\n\n' + note
    const body = read(intro + 'Export\n\n' + local)
    expect(body, section).toMatchObject({ description: 'Export', rest: local })
    expect(withoutMirror(local)).toBe('')
    const description = 'Veröffentlichen\n\n' + section + '\n\nVom Anbieter'
    expect(read(intro + bodyText(withDescription(body, description)))).toMatchObject({ description, rest: local })
  }
})

it('unterscheidet Verweise im Absatz oder im Linkziel vom Namen des Abschnitts', () => {
  const description =
    '## [Beginn](#Kommentare)\n\n[Kommentare auf GitHub](#hier) in einem Satz.\n\n## [Kommentare auf GitHub]'
  expect(read(intro + description + '\n\n## Kommentare').description).toBe(description)
})

it('maskiert eingerückten Code positionsgetreu, lässt Absatzfortsetzungen und Unterpunkte stehen', () => {
  const text = '## Tickets\n\nAbsatz\n    Fortsetzung\n\n    Code\n\tBeispiel\n\n- Eins\n    - Zwei'
  expect(recordLayout(text).visible).toBe(text.replace('Code', '    ').replace('\tBeispiel', '         '))
})

it('meldet den Zeilenanfang eines offenen Beispiels und lässt die eigene Überschrift sichtbar', () => {
  const prefix = '## Tickets\n\n- Eins\n\n'
  const open = prefix + '  ~~~md\n  Beispiel'
  expect(recordLayout(open).openFrom).toBe(prefix.length)
  expect(recordLayout(open + '\n  ~~~').openFrom).toBeUndefined()
  expect(recordLayout(open + '\n\n## Kommentare').own).toBe(open.length + 2)
})

it('erkennt den Einzug eines leeren Listenpunkts bis zur eigenen Überschrift', () => {
  for (const [marker, indent] of [
    ['-', 2],
    ['+   ', 2],
    ['*\t', 2],
    ['1.', 3],
    ['12)', 4],
    ['- Text\n-', 2],
    ['- Text\n\n  -', 4],
    ['1. Text\n\n   *', 5]
  ] as const) {
    for (const fence of ['~~~', '```']) {
      const prefix = ' '.repeat(indent)
      const block = marker + '\n' + prefix + fence + 'md\n' + prefix + '## Kommentare\n' + prefix + '  ' + fence
      const description = 'Export\n\n' + block
      const rest = '## Kommentare auf GitHub\n\nPrivat\n\n' + fence + 'log\nLog\n' + fence
      const body = read(intro + description + '\n\n' + rest)
      expect(body, block).toMatchObject({ description, rest })
      expect(bodyText(withDescription(body, 'Neu')), block).toBe('Neu\n\n' + rest)
    }
  }
})

it('beendet leere Punkte vor einer Leerzeile und unterscheidet sie von einer Unterstreichung', () => {
  for (const start of ['-\n\n', '1.\n\n', 'Text\n-\n', 'Text\n*\n']) {
    const description = start + '   ~~~md\n    ~~~\n\n## Kommentare\nBeispiel\n~~~'
    expect(read(intro + description + '\n\n## Übergaben'), start).toMatchObject({ description, rest: '## Übergaben' })
  }
})
