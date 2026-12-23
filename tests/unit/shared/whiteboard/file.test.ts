import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { INKS, type Board } from '@src/shared/whiteboard/board'
import { readWhiteboard, whiteboardText } from '@src/shared/whiteboard/file'
import type { WhiteboardPage } from '@src/shared/whiteboard/saved'

const board: Board = {
  strokes: [
    { id: 's1', tool: 'pen', points: [1, 2, 30, 40], color: INKS.red },
    { id: 's2', tool: 'arrow', points: [0, 0, 50, 50], color: INKS.white }
  ],
  notes: [{ id: 'n1', x: 10, y: 20, text: 'Idee' }]
}
const page: WhiteboardPage = {
  key: 'workspace:1',
  title: 'Entwurf',
  view: { kind: 'saved', workspace: '7f0c5a3e-1a2b-4c3d-8e4f-5a6b7c8d9e0f' }
}

const textOf = (...args: Parameters<typeof whiteboardText>): string => {
  const written = whiteboardText(...args)
  if ('reason' in written) throw new Error(written.reason)
  return written.text
}
/** Das rohe JSON, wie ein anderes Programm es ändert. */
interface RawCanvas {
  eigen?: boolean
  nodes: Record<string, unknown>[]
  edges: unknown[]
  metadata: {
    frontmatter?: unknown
    minimap: {
      version: number
      groups?: string[]
      page: { view: unknown }
      strokes: (Record<string, unknown> | null)[]
    }
  }
}
const change = (text: string, edit: (data: RawCanvas) => void): string => {
  const data = JSON.parse(text) as RawCanvas
  edit(data)
  return JSON.stringify(data)
}

describe('Whiteboard als .canvas', () => {
  it('Notizen sind Textknoten, Striche und Seite stehen in der Erweiterung', () => {
    expect(JSON.parse(textOf(board, { page }))).toEqual({
      nodes: [
        {
          id: 'n1',
          type: 'text',
          x: 10,
          y: 20,
          width: 200,
          height: 120,
          color: '3',
          text: 'Idee',
          minimap: { kind: 'sticky' }
        }
      ],
      edges: [],
      metadata: {
        version: '1.0-1.0',
        minimap: { version: 1, page, strokes: board.strokes.map((stroke) => ({ ...stroke, width: 4 })) }
      }
    })
  })

  it('was geschrieben ist, liest sich wieder so, auch in eine vorhandene Datei', () => {
    const id = fc.uuid()
    const position = fc.integer({ min: -5000, max: 5000 })
    const strokes = fc.uniqueArray(
      fc.record({
        id,
        tool: fc.constantFrom('pen' as const, 'arrow' as const),
        points: fc
          .array(fc.tuple(position, position), { minLength: 2, maxLength: 6 })
          .map((points): readonly number[] => points.flat()),
        color: fc.constantFrom(...Object.values(INKS))
      }),
      { selector: (stroke) => stroke.id, maxLength: 5 }
    )
    const notes = fc.uniqueArray(fc.record({ id, x: position, y: position, text: fc.string() }), {
      selector: (note) => note.id,
      maxLength: 5
    })
    const boards = fc.record({ strokes, notes })
    void fc.assert(
      fc.property(boards, boards, (first, second) => {
        const text = textOf(first)
        expect(readWhiteboard(text)).toEqual({ board: first })
        expect(readWhiteboard(textOf(second, { current: text }))).toEqual({ board: second })
      })
    )
  })

  it('Speichern behält, was das Whiteboard nicht kennt', () => {
    const foreign = {
      card: { id: 'k', type: 'file', x: 0, y: 0, width: 9, height: 9, file: 'README.md' },
      brush: { id: 'b', tool: 'brush', points: [0, 0, 1, 1], opacity: 50 },
      edge: { id: 'e', fromNode: 'k', toNode: 'n1' }
    }
    const current = change(textOf(board, { page }), (data) => {
      data.eigen = true
      data.nodes[0]!['width'] = 400
      data.nodes.push(foreign.card)
      data.edges.push(foreign.edge)
      data.metadata.frontmatter = { a: 1 }
      data.metadata.minimap.groups = ['g']
      data.metadata.minimap.strokes[0]!['width'] = 9
      data.metadata.minimap.strokes.unshift(foreign.brush)
    })
    const next = { strokes: [board.strokes[0]!], notes: [{ ...board.notes[0]!, text: 'Neu' }] }
    const data = JSON.parse(textOf(next, { current }))
    expect(data).toMatchObject({
      eigen: true,
      nodes: [{ id: 'n1', width: 400, text: 'Neu' }, foreign.card],
      edges: [foreign.edge],
      metadata: { frontmatter: { a: 1 }, minimap: { groups: ['g'], page } }
    })
    expect(data.metadata.minimap.strokes).toEqual([foreign.brush, { ...board.strokes[0], width: 9 }])
    // Mit der Notiz geht nur ihre Kante.
    expect(JSON.parse(textOf({ strokes: [], notes: [] }, { current }))).toMatchObject({
      nodes: [foreign.card],
      edges: []
    })
  })

  it('schreibt nicht in eine Datei aus einer neueren Fassung', () => {
    const current = change(textOf(board), (data) => (data.metadata.minimap.version = 2))
    expect(whiteboardText(board, { current })).toEqual({ reason: 'newer-version' })
    expect(readWhiteboard(current)).toEqual({ reason: 'newer-version' })
  })

  it('kaputte Einträge fallen einzeln weg, eine ungültige Ansicht der Seite auch', () => {
    const text = change(textOf(board, { page }), (data) => {
      data.metadata.minimap.page.view = { kind: 'saved', workspace: '../x' }
      data.metadata.minimap.strokes.push(
        { ...board.strokes[0], id: 's3', color: 'url(https://example.org)' },
        { ...board.strokes[0], id: 's4', points: [1, 2, 3] },
        { ...board.strokes[0], points: [9, 9, 9, 9] },
        null
      )
    })
    expect(readWhiteboard(text)).toEqual({ board, page: { key: page.key, title: page.title } })
  })
})
