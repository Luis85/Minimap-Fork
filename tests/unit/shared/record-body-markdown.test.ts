/** E306: Nur echte Überschriften und Marken grenzen Beschreibung und lokale Abschnitte ab. */
import { expect, it } from 'vitest'
import { appendUnder, bodyHeading, bodyText, readBody, withDescription, withoutMirror } from '@src/shared/record-body'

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
