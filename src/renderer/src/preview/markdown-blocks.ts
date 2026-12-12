import type { Token } from 'markdown-it'
import { lineCount } from './line-count'

export interface MarkdownBlock {
  /** Verbindet den Block mit data-source-block innerhalb derselben Darstellung. */
  id: number
  kind: 'heading' | 'paragraph' | 'code'
  /** Zeilen der Datei ab eins, beide einschließlich. */
  startLine: number
  endLine: number
  /** UTF-16-Positionen für source.slice(start, end), ohne abschließenden Zeilenumbruch. */
  start: number
  end: number
}

function blockKind(type: string): MarkdownBlock['kind'] | undefined {
  switch (type) {
    case 'heading_open':
      return 'heading'
    case 'paragraph_open':
      return 'paragraph'
    case 'code_block':
    case 'fence':
      return 'code'
    default:
      return undefined
  }
}

/** Markdown-it zählt ab dem Rumpf und vereinheitlicht die Zeilenenden vor dem Parsen. */
export function markBlocks(tokens: Token[], source: string, body: string): MarkdownBlock[] {
  const offset = source.length - body.length
  const linesBefore = lineCount(source.slice(0, offset))
  const starts = [offset]
  const ends = []
  for (const match of body.matchAll(/\r\n?|\n/g)) {
    ends.push(offset + match.index)
    starts.push(offset + match.index + match[0].length)
  }
  ends.push(source.length)

  const blocks: MarkdownBlock[] = []
  for (const [index, token] of tokens.entries()) {
    if (token.type === 'table_open' || token.type === 'table_close') token.meta = { ...token.meta, documentTable: true }
    const kind = blockKind(token.type)
    if (!kind || !token.map) continue
    const [first, after] = token.map
    const id = blocks.length
    blocks.push({
      id,
      kind,
      startLine: linesBefore + first + 1,
      endLine: linesBefore + after,
      start: starts[first]!,
      end: ends[after - 1]!
    })
    // Enge Listen haben kein <p>. Der Listeneintrag trägt dann den Bezug.
    const element = token.hidden ? tokens[index - 1]! : token
    if (token.type === 'fence') token.meta = { ...token.meta, blockId: id }
    else element.attrSet('data-source-block', String(id))
  }
  return blocks
}
