import MarkdownIt, { type Token } from 'markdown-it'
import { recordLayout } from './record-body'

const markdown = new MarkdownIt()
type Range = { start: number; after: number }

/**
 * Auch innerhalb von Zitaten gehört Code nicht zur Auswahl. Zwei benachbarte Listenpunkte
 * können je ein eigenes Zitat enthalten. Wo eines endet, entscheidet der Markdown-Parser
 * wie in der Vorschau. Die Zeilennummern beziehen sich weiter auf den ungekürzten Text.
 */
function sectionBlocks(lines: string[], start: number, end: number) {
  const hidden = new Set<number>()
  const following = new Map<number, number>()
  const definitions = new Map<number, Range>()
  const quotes = new Map<number, Range>()
  if (start >= end) return { hidden, following, definitions, quotes }
  const section = lines.slice(start, end)
  const tokens: Token[] = []
  markdown.block.parse(section.join('\n'), markdown, {}, tokens)
  for (const { type, map, level } of tokens) {
    if (!map) continue
    if (type === 'reference_definition' || (type === 'blockquote_open' && level === 0)) {
      const blocks = type === 'reference_definition' ? definitions : quotes
      const span = { start: start + map[0], after: start + map[1] }
      for (let at = span.start; at < span.after; at++) blocks.set(at, span)
    }
    if (type !== 'code_block' && type !== 'fence') continue
    for (let i = map[0]; i < map[1]; i++) hidden.add(start + i)
    // Zwischen einer Linkdefinition und ihrem Beispiel würde eine neue Liste
    // den Code trotz Leerzeile in einen Unterpunkt verwandeln.
    if (level === 0 && type === 'code_block') {
      let at = start + map[0]
      while (at > start && !lines[at - 1]!.trim()) at--
      following.set(at, start + map[1])
    }
  }
  return { hidden, following, definitions, quotes }
}

/** Pfade und Zeilen der Ticketliste. Die Grenzen sind dieselben wie für die lokalen Abschnitte, auch bei Codebeispielen. */
export function ticketList(body: string) {
  const text = body.replaceAll('\r\n', '\n')
  const { lines, sections, openFrom } = recordLayout(text)
  // Die Beschreibung ist hier schon von der Akte getrennt. Bis zum Ende offene Beispiele gehören zum Code.
  const before = openFrom === undefined ? lines.length : text.slice(0, openFrom).split('\n').length - 1
  const section = sections.find(({ name, content }) => name === '## Tickets' && content <= before)
  const end = Math.min(before, section?.end ?? before)
  const rows = new Map<number, { path: string; at: number }[]>()
  const paths = new Set<string>()
  const { hidden, following, definitions, quotes } = sectionBlocks(text.split('\n'), section?.content ?? end, end)
  if (section) {
    for (let i = section.content; i < end; i++) {
      if (hidden.has(i)) continue
      const entries = lines[i]!.matchAll(/(?:^|[\s(`])([\w.\-/]+\/issues\/[^\s`/]+\.md)(?=[\s)`]|$)/g)
      for (const match of entries) {
        const path = match[1]!
        paths.add(path)
        const row = rows.get(i) ?? []
        row.push({ path, at: match.index + match[0].length - path.length })
        rows.set(i, row)
      }
    }
  }
  // Vorne maskierte Beispiele brauchen ihren eigenen Absatz. Eine vorangestellte
  // Liste könnte vier Leerzeichen plötzlich zur Einrückung eines Unterpunkts machen.
  let insert = section?.content ?? end
  while (insert < end && !lines[insert]!.trim()) insert++
  return { paths: [...paths], rows, start: section?.content, end, insert, following, definitions, quotes }
}
