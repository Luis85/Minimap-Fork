import { it, expect } from 'vitest'
import { renderMarkdownFile } from '@src/renderer/src/preview/markdown'
import { selectedText } from '@src/renderer/src/preview/document-selection'

it('trennt eine Auswahl über mehrere formatierte Absätze vom genauen Markdown mit YAML und CRLF', async () => {
  const source = '---\r\ntitle: Titel\r\n---\r\nVor **Fluss** und [Ort](ort.md).\r\n\r\nZweiter *Absatz* danach.'
  const { html, blocks } = await renderMarkdownFile(source, 'de')
  const article = document.createElement('article')
  article.innerHTML = html
  const range = document.createRange()
  range.setStart(article.querySelector('strong')!.firstChild!, 0)
  range.setEnd(article.querySelector('em')!.firstChild!, 6)
  const selection = selectedText(article, range, source, blocks)
  expect(selection).toEqual({
    start: source.indexOf('**'),
    end: source.indexOf(' danach'),
    startLine: 4,
    endLine: 6,
    quote: 'Fluss und Ort.\n\nZweiter Absatz',
    markdown: '**Fluss** und [Ort](ort.md).\r\n\r\nZweiter *Absatz*'
  })
})

it('unterscheidet wiederholte Wörter und lässt Teilwörter innerhalb der Auszeichnung stehen', async () => {
  const source = 'Ort und Ort, dann **Ort**.'
  const { html, blocks } = await renderMarkdownFile(source, 'de')
  const article = document.createElement('article')
  article.innerHTML = html
  const range = document.createRange()
  const word = article.querySelector('strong')!.firstChild!
  range.setStart(word, 1)
  range.setEnd(word, 3)
  expect(selectedText(article, range, source, blocks)).toMatchObject({
    quote: 'rt',
    markdown: 'rt',
    start: source.lastIndexOf('rt')
  })
  range.collapse()
  expect(selectedText(article, range, source, blocks)).toBeUndefined()
})
it('überspringt den Fußnotenknopf, behält aber den Markdown-Verweis in der Quelle', async () => {
  const source = '**Wert**[^1] und *Zeit*\n\n[^1]: Sensor'
  const { html, blocks } = await renderMarkdownFile(source, 'de')
  const article = document.createElement('article')
  article.innerHTML = html
  const range = document.createRange()
  range.setStart(article.querySelector('strong')!.firstChild!, 0)
  range.setEnd(article.querySelector('em')!.firstChild!, 4)
  expect(selectedText(article, range, source, blocks)).toMatchObject({
    quote: 'Wert und Zeit',
    markdown: '**Wert**[^1] und *Zeit*'
  })
})
