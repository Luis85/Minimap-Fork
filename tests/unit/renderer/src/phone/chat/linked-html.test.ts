/** Verweise im gezeichneten Text einer Antwort (remote-control/275). */
import { expect, it } from 'vitest'
import { linkedHtml } from '@src/renderer/src/phone/chat/linked-html'
import { renderMessageMarkdown } from '@src/renderer/src/preview/markdown-message'
import { inertHtml } from '@src/renderer/src/sessions/native-block-view'

const address = 'https://github.com/kim/shop/pull/12'
const known = ['#12', 'shop/7', 'Ticket 7', address, '.scratch/shop/issues/07-kasse.md']
function draw(text: string, grows = false) {
  const box = document.createElement('div')
  box.innerHTML = linkedHtml(inertHtml(renderMessageMarkdown(text, 'de')), (one) => known.includes(one), grows)
  const links = [...box.querySelectorAll('[role=link]')]
  return { box, links: links.map((link) => [link.textContent, link.getAttribute('data-reference')]) }
}

it.each([
  ['Absatz', 'Siehe #12.', [['#12', '#12']]],
  ['fett', '**shop/7** fertig', [['shop/7', 'shop/7']]],
  [
    'Liste',
    '- Ticket 7\n- #12',
    [
      ['Ticket 7', 'Ticket 7'],
      ['#12', '#12']
    ]
  ],
  ['Tabelle', '| a |\n| - |\n| shop/7 |', [['shop/7', 'shop/7']]],
  ['kurzer Code', 'in `shop/7`', [['shop/7', 'shop/7']]],
  ['Pfad als Code', '`.scratch/shop/issues/07-kasse.md`', [[known[4], known[4]]]],
  ['Adresse', `Hier: ${address}`, [[address, address]]],
  ['Link auf den Pull Request', `[Der **PR**](${address})`, [['Der PR', address]]],
  ['Link auf die Datei', '[Kasse](.scratch/shop/issues/07-kasse.md)', [['Kasse', known[4]]]]
])('macht sie antippbar: %s', (_name, text, links) => {
  expect(draw(text).links).toEqual(links)
})

it.each([
  '```\nshop/7 #12\n```',
  '    shop/7',
  '#99 und fremd/7',
  '[#12](https://example.org)',
  '[x](https://example.org)'
])('lässt Text: %s', (text) => {
  expect(draw(text).links).toEqual([])
})

it('ändert den Text nicht und nimmt kein HTML aus der Nachricht', () => {
  const { box, links } = draw('<span role="link" data-reference="#99">x</span> <img src=x onerror=1> shop/7 & #12')
  expect(links).toEqual([
    ['shop/7', 'shop/7'],
    ['#12', '#12']
  ])
  expect(box.querySelector('img')).toBeNull()
  expect(box.textContent).toContain('& #12')
})

it('wartet am Ende einer wachsenden Antwort: Aus #12 kann noch #123 werden', () => {
  expect(draw('shop/7 und #12', true).links).toEqual([['shop/7', 'shop/7']])
  expect(draw('shop/7 und #12 ist', true).links).toHaveLength(2)
  expect(draw(`Hier: ${address}`, true).links).toEqual([])
})
