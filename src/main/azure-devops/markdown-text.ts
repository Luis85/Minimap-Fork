/**
 * Ein mehrzeiliges Feld aus Azure DevOps als einfaches Markdown (azure-devops/03): Absätze, Überschriften, Listen, Links
 * mit `http(s)`, Code, fett und kursiv; alles andere als Text, Bilder als Links. Markdown geht denselben Weg: `markdown-it`
 * macht ohne rohes HTML erst HTML daraus.
 */
import MarkdownIt from 'markdown-it'
import type { WorkItemText } from '../ports/azure-devops'
import { fromHtml } from '../../shared/markdown/from-html'

/** Tags, an denen ein Feld ohne genanntes Format als HTML gilt. */
const TAGS =
  /<\/?(?:p|div|span|br|b|i|u|em|strong|a|img|ul|ol|li|h[1-6]|table|thead|tbody|tr|td|th|pre|code|blockquote|font|hr|script|style)\b/i

export function createFieldMarkdown() {
  const parser = new MarkdownIt('commonmark', { html: false })
  return ({ text, format }: WorkItemText): string => {
    const html = format ? format === 'html' : TAGS.test(text)
    return fromHtml(html ? text : parser.render(text))
  }
}
