import type { MarkdownBlock } from './markdown-blocks'
import { readSearchText } from './document-search'

/** Text für die Zwischenablage und unveränderte Quellspanne für den Review-Anker.
 * start und end sind UTF-16-Positionen (Ende exklusiv), Zeilen ab eins. */
export interface DocumentSelection {
  quote: string
  markdown: string
  start: number
  end: number
  startLine: number
  endLine: number
}

interface Piece {
  node: Text
  block: HTMLElement
  from: number
  to: number
}
const selector = '[data-source-block]'

function piecesOf(root: HTMLElement, range: Range): Piece[] {
  const parts: Piece[] = []
  for (const { node } of readSearchText(root).segments) {
    if (!range.intersectsNode(node)) continue
    const block = node.parentElement?.closest<HTMLElement>(selector)
    if (!block || block.closest('[hidden]')) continue
    const from = node === range.startContainer ? range.startOffset : 0
    const to = node === range.endContainer ? range.endOffset : node.length
    if (to > from) parts.push({ node, block, from, to })
  }
  return parts
}

function delimiters(tag: string): string[] {
  if (tag === 'STRONG') return ['**', '__']
  if (tag === 'EM') return ['*', '_']
  if (tag === 'S' || tag === 'DEL') return ['~~']
  if (tag === 'MARK') return ['==']
  if (tag === 'SUB') return ['~']
  if (tag === 'SUP') return ['^']
  if (tag === 'CODE') return ['`']
  if (tag === 'A') return ['[']
  return []
}

/** Die Zeichen der Auszeichnung gehören nur bei vollständig markiertem Rand dazu. */
function bounds(node: Text, block: HTMLElement, raw: string, offset: number) {
  let start = offset
  let end = offset + node.length
  for (let parent = node.parentElement; parent && parent !== block; parent = parent.parentElement) {
    for (const delimiter of delimiters(parent.tagName)) {
      if (raw.slice(0, start).endsWith(delimiter)) start -= delimiter.length
      if (delimiter === '[') {
        const close = /^\]\((?:\\.|[^)\n])*\)/.exec(raw.slice(end))
        if (close) end += close[0].length
      } else if (raw.startsWith(delimiter, end)) end += delimiter.length
    }
  }
  return { start, end }
}

function selectedEdge(
  part: Piece,
  offset: number,
  outer: { start: number; end: number },
  end: boolean,
  partial: boolean
) {
  if (partial) return offset + (end ? part.to : part.from)
  if (end) return part.to === part.node.length ? outer.end : offset + part.to
  return part.from === 0 ? outer.start : offset + part.from
}

function codeStart(block: MarkdownBlock, raw: string) {
  return block.kind === 'code' && /^\s*(?:\x60{3}|~{3})/.test(raw) ? raw.indexOf('\n') + 1 : 0
}
function sourceEdge(part: Piece, block: MarkdownBlock, source: string, end: boolean, partial: boolean) {
  const raw = source.slice(block.start, block.end)
  let at = codeStart(block, raw)
  for (const { node } of readSearchText(part.block).segments) {
    if (node.parentElement?.closest(selector) !== part.block) continue
    const offset = raw.indexOf(node.data, at)
    if (offset < 0) {
      if (node === part.node) return undefined
      continue
    }
    const outer = bounds(node, part.block, raw, offset)
    if (node === part.node) return block.start + selectedEdge(part, offset, outer, end, partial)
    at = outer.end
  }
  return undefined
}

function visibleText(parts: Piece[]) {
  let result = ''
  let previous: HTMLElement | undefined
  for (const part of parts) {
    if (previous && previous !== part.block) result += '\n\n'
    result += part.node.data.slice(part.from, part.to)
    previous = part.block
  }
  return result
}

export function selectedText(
  root: HTMLElement,
  range: Range,
  source: string,
  blocks: readonly MarkdownBlock[]
): DocumentSelection | undefined {
  if (range.collapsed || !root.contains(range.commonAncestorContainer)) return undefined
  const parts = piecesOf(root, range)
  const first = parts[0],
    last = parts.at(-1)
  if (!first || !last) return undefined
  const left = blocks[Number(first.block.dataset['sourceBlock'])]
  const right = blocks[Number(last.block.dataset['sourceBlock'])]
  if (!left || !right) return undefined
  const partial = first.node === last.node && (first.from > 0 || last.to < last.node.length)
  const start = sourceEdge(first, left, source, false, partial)
  const end = sourceEdge(last, right, source, true, partial)
  if (start === undefined || end === undefined || end <= start) return undefined
  const quote = visibleText(parts)
  if (!quote.trim()) return undefined
  const line = (block: MarkdownBlock, offset: number) =>
    block.startLine + source.slice(block.start, offset).split(/\r\n?|\n/).length - 1
  return {
    quote,
    markdown: source.slice(start, end),
    start,
    end,
    startLine: line(left, start),
    endLine: line(right, end - 1)
  }
}

/** Gegenrichtung zur Auswahl: Jeder sichtbare Textknoten bekommt seinen Quellbereich.
 * Ein Durchlauf pro Darstellung genügt auch bei überlappenden Rückmeldungen. */
export function sourceSpans(article: HTMLElement, source: string, blocks: readonly MarkdownBlock[]) {
  const cursors = new Map<HTMLElement, number>()
  const spans = []
  for (const { node } of readSearchText(article).segments) {
    const element = node.parentElement?.closest<HTMLElement>(selector)
    const block = element && blocks[Number(element.dataset['sourceBlock'])]
    if (!element || !block) continue
    const raw = source.slice(block.start, block.end)
    const from = cursors.get(element) ?? codeStart(block, raw)
    const offset = raw.indexOf(node.data, from)
    if (offset < 0) continue
    const start = block.start + offset
    spans.push({ element, node, start, end: start + node.length })
    cursors.set(element, bounds(node, element, raw, offset).end)
  }
  return spans
}
