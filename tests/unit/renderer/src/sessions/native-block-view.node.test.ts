import blocks from '@fixtures/native-agent-sessions/blocks.json'
import { describe, expect, it } from 'vitest'
import { parse } from 'valibot'
import { nativeBlock, readNativeBlock } from '@src/shared/sessions/native-blocks'
import { blockSource, blockSources, blockText, inertHtml } from '@src/renderer/src/sessions/native-block-view'
import type { NativeRow } from '@src/renderer/src/sessions/native-timeline'

const read = (raw: object) => parse(nativeBlock, readNativeBlock(raw))

describe('Darstellung der Inhaltsblöcke', () => {
  it('baut für Code, Formel und Diagramm einen Zaun, den der Inhalt nicht schließen kann', () => {
    const code = read({ ...blocks.code, code: 'a ```` b' })
    expect(blockSource(code)).toBe('`````ts\na ```` b\n`````\n')
    expect(blockSource(read(blocks.math))).toBe('$$\na^2 + b^2 = c^2\n$$\n')
    expect(blockSource(read(blocks.diagram))).toBe('```mermaid\nflowchart LR\n  A --> B\n```\n')
    expect(blockSource(read(blocks.markdown))).toBe(blocks.markdown.text)
  })

  it('stellt unbekannte Inhalte nie dar, sondern zeigt die Textalternative', () => {
    const fallback = read(blocks.unknownType)
    expect(blockSource(fallback)).toBeUndefined()
    expect(blockText(fallback)).toBe('Drei Messwerte: 1, 2, 3')
    expect(blockText(read(blocks.diagram))).toBe(blocks.diagram.source)
  })

  it('lässt laufende Blöcke als Klartext stehen und rendert nur fertige', () => {
    const rows = [
      { id: 'b1', kind: 'block', sessionId: 's', runId: 'r', block: read(blocks.markdown) },
      { id: 'b2', kind: 'block', sessionId: 's', runId: 'r', block: read({ ...blocks.code, status: 'streaming' }) },
      { id: 'b3', kind: 'block', sessionId: 's', runId: 'r', block: read(blocks.unknownType) },
      { id: 'a1', kind: 'assistant' }
    ] as NativeRow[]
    expect(blockSources(rows)).toEqual([['b-1:1', blocks.markdown.text]])
  })

  it('macht Links und Bildquellen inaktiv', () => {
    expect(inertHtml('<a href="https://x">x</a><span data-image-source="https://y"></span>')).toBe(
      '<a data-href="https://x">x</a><span data-inert-image="https://y"></span>'
    )
    expect(inertHtml('<svg><a href="https://x" xlink:href="https://x"></a></svg>')).not.toMatch(/ (xlink:)?href="/)
  })
})
