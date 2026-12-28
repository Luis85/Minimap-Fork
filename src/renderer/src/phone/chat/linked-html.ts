/**
 * Macht im gezeichneten Text einer Antwort die Verweise antippbar, deren Ziel der Rechner gefunden hat
 * (remote-control/275), auch in Tabellen und kurzem Code. In Codeblöcken und Zeichnungen bleibt alles Text.
 */
import { linkParts } from '../../../../shared/interactions/report-links'

/** Die Stelle, die ein Verweis nennt. */
export const REFERENCE = 'data-reference'
const UNTOUCHED = 'a, pre, svg, button, .chat-code, .katex'

function linkOf(reference: string, content: readonly Node[]): HTMLElement {
  const link = document.createElement('span')
  link.className = 'page-link'
  link.setAttribute('role', 'link')
  link.setAttribute('tabindex', '0')
  link.setAttribute(REFERENCE, reference)
  link.append(...content)
  return link
}

/** `leads`: ob diese Stelle irgendwohin führt. `grows`: Am Ende kommt noch Text, aus `#37` wird vielleicht `#372`. */
export function linkedHtml(html: string, leads: (text: string) => boolean, grows: boolean): string {
  const { content } = Object.assign(document.createElement('template'), { innerHTML: html })
  const texts: Text[] = []
  const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) texts.push(walker.currentNode as Text)
  const last = texts.findLast(({ data }) => data.trim())

  for (const text of texts) {
    if (text.parentElement?.closest(UNTOUCHED)) continue
    const parts = linkParts(text.data)
    const open = (index: number): boolean => grows && text === last && index === parts.length - 1
    if (!parts.some((part, index) => part.link && !open(index) && leads(part.text))) continue
    text.replaceWith(
      ...parts.map((part, index) => {
        const node = document.createTextNode(part.text)
        return part.link && !open(index) && leads(part.text) ? linkOf(part.text, [node]) : node
      })
    )
  }
  for (const anchor of content.querySelectorAll('a')) {
    // Der Titel nennt immer das wirkliche Ziel (`markdown-base.ts`), auch wenn es nicht im Netz liegt.
    const [target, ...more] = linkParts(anchor.title)
    if (more.length || !target?.link || !leads(target.text) || (grows && !!last && anchor.contains(last))) continue
    anchor.replaceWith(linkOf(target.text, [...anchor.childNodes]))
  }
  const box = document.createElement('div')
  box.append(content)
  return box.innerHTML
}
