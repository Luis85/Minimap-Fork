/** Eine Endezeile allein weist keinen Abschnitt als öffentlich aus (native-pull-requests/36). */
import { expect, it } from 'vitest'
import { bodyText, readBody, withDescription } from '@src/shared/record-body'
import { countOf } from './record-headings.testutil'

const initial = { description: 'Text', rest: '## Übergaben\n\n- Eigen' }
const note = 'Interne Notiz'
const block = '## Kommentare\n\n' + note
const text = 'Text\n\n' + block
const donor = bodyText(withDescription(readBody(bodyText(initial), undefined, 'andere'), text))
const read = (content: string) => readBody(content, undefined, 'hier')

function check(content: string) {
  expect(read(content).description).not.toContain(note)
  const updated = bodyText(withDescription(read(content), 'Neu'))
  expect(countOf(updated, note)).toBe(1)
  expect(read(updated).description).toBe('Neu')
  expect(bodyText(withDescription(read(updated), 'Neu'))).toBe(updated)
}

it('bewahrt den ganzen markierten Rumpf einer anderen Akte privat', () => {
  check(donor)
})

it('erkennt eine fremde Endezeile auch nach gleichem Anfang und bei derselben Kennung', () => {
  const marked = bodyText(withDescription(read(bodyText(initial)), text))
  check(marked.slice(marked.indexOf('Text')))
})

it('nimmt bei einer alten Endezeile ohne erkennbare Überschrift keine Notiz auf', () => {
  check('Text\n\n' + note + '\n\n<!-- minimap: Ende der Beschreibung 5-00000000 -->')
})

it('hält die unsichere Passage bei fehlender Endezeile und Überschrift zurück', () => {
  const marked = bodyText(withDescription(read(bodyText(initial)), text))
  check(marked.replace(block, note).replace(/^<!-- minimap: Ende der Beschreibung .* -->$/m, ''))
})
