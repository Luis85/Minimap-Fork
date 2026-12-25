import { describe, expect, it } from 'vitest'
import { readBpmn, writeBpmn } from '@src/shared/workflows/bpmn'
import { parseDocument } from '@src/shared/workflows/bpmn/xml'

const count = <T>(length: number, item: (index: number) => T) => Array.from({ length }, (_, index) => item(index))
const html = '<a xmlns="http://www.w3.org/1999/xhtml">'

/**
 * Formen, an denen der Parser quadratisch hängt. Die Größen kosten ihn je rund 3 bis 10 Sekunden,
 * die Ablehnung wenige Millisekunden. Die Grenze liegt weit über dem einen und unter dem anderen.
 */
describe('Bösartiges XML hält den Leser nicht auf', () => {
  it.each([
    ['<! mit Leerzeichen ohne Ende', 'xml', () => '<a><!' + ' '.repeat(100_000)],
    ['<! mit Leerzeichen und Ende', 'xml', () => '<a><!' + ' '.repeat(100_000) + 'x></a>'],
    ['<! hinter einem Endtag mit Anführungszeichen', 'xml', () => `<a></"b><!${' '.repeat(100_000)}"></a>`],
    ['Verarbeitungsanweisungen ohne Ende', 'xml', () => '<a>' + '<?a '.repeat(13_000)],
    ['Elemente ohne Ende', 'xml', () => '<a>' + '<b'.repeat(15_000)],
    ['Kommentare ohne Ende', 'xml', () => '<a>' + '<!--'.repeat(12_000)],
    ['CDATA ohne Ende', 'xml', () => '<a>' + '<![CDATA['.repeat(20_000)],
    ['Anführungszeichen ohne Ende', 'xml', () => '<a>' + '<b c="'.repeat(16_000)],
    [
      'lauter verschiedene Elementnamen',
      'unsupported',
      () => `<a>${count(28_000, (i) => `<b${i}></b${i}>`).join('')}</a>`
    ],
    ['Namensräume in jeder Ebene', 'unsupported', () => '<a xmlns:b="c">'.repeat(25_000) + '</a>'.repeat(25_000)],
    ['Endtags ohne Anfang zwischen Text', 'xml', () => '<a>' + 'x</c>x<d/>'.repeat(20_000) + '</a>'],
    ['Endtags ohne Anfang vor Kommentaren', 'xml', () => '<a>' + 'x</c>x<!---->'.repeat(20_000) + '</a>'],
    ['leere Endtags zwischen Text', 'xml', () => '<a>' + 'x</>x<d/>'.repeat(20_000) + '</a>'],
    ['Endtags mit führendem Leerzeichen', 'xml', () => '<a>' + 'x</ a>x<d/>'.repeat(20_000) + '</a>'],
    ['Kommentare neben der Wurzel', 'unsupported', () => '<a/>' + '<!---->'.repeat(30_000)],
    ['HTML-Textfelder', 'unsupported', () => html + '<textarea>&amp;'.repeat(7_000) + '</textarea ></a>']
  ])(
    '%s',
    (_, reason, text) => {
      const xml = text()
      const start = performance.now()
      expect(readBpmn(xml)).toEqual({ reason })
      expect(performance.now() - start).toBeLessThan(2_000)
    },
    60_000
  )
})

describe('Gültiges XML', () => {
  it.each([
    ['ein Kommentar', '<a><!-- <! <?x <b " \' --></a>'],
    ['CDATA', '<a><![CDATA[ <!   <?x <!-- <b " ]]></a>'],
    ['eine Verarbeitungsanweisung', '<?xml version="1.0"?><?x <! <b " ?><a/>'],
    ['ein Attribut mit spitzer Klammer', `<a b="> ' />" c='> " '><d /></a >`],
    ['Leerraum im Endtag', '<a><b:c>x</b:c \t\r\n>x<d/></a\n>'],
    ['Anführungszeichen im Text', '<a>" <b/> \' </a>']
  ])('bleibt lesbar: %s', (_, text) => {
    expect(parseDocument(text)?.documentElement.nodeName).toBe('a')
  })

  it('leeres CDATA zwischen Text hält den Leser nicht auf und ändert den Inhalt nicht', () => {
    const start = performance.now()
    const root = parseDocument(
      '<a>' + 'x<![CDATA[]]>y<d/>'.repeat(20_000) + '<![CDATA[<![CDATA[]]></a>'
    )?.documentElement
    expect(performance.now() - start).toBeLessThan(2_000)
    expect(root?.childNodes.length).toBe(40_001)
    expect(root?.textContent).toBe('xy'.repeat(20_000) + '<![CDATA[')
  }, 60_000)

  it('wird auch nahe der Grenze von 1 Mio. Zeichen gelesen', () => {
    const box = { x: 0, y: 0, width: 40, height: 40 }
    const definition = {
      id: 'Gross',
      name: 'Gross',
      nodes: count(5_000, (i) => ({ ...box, id: `n${i}`, kind: 'human' as const, name: 'x <! <?y -->' })),
      lanes: [],
      flows: []
    }
    const xml = writeBpmn(definition)
    if ('reason' in xml) throw new Error(xml.reason)
    expect(xml.text.length).toBeGreaterThan(700_000)
    expect(xml.text.length).toBeLessThan(1_000_000)
    expect(readBpmn(xml.text)).toMatchObject({ definition })
  }, 60_000)
})
