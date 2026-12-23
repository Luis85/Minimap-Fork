import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { INKS, type Board, type Stroke } from '@src/shared/whiteboard/board'
import { readWhiteboard, whiteboardText } from '@src/shared/whiteboard/file'
import { BOARD_LIMITS, boardSchema } from '@src/shared/whiteboard/schema'
import type { WhiteboardPage } from '@src/shared/whiteboard/saved'

const board: Board = {
  strokes: [
    { id: 's1', tool: 'pen', points: [1, 2, 30, 40], color: INKS.red },
    { id: 's2', tool: 'arrow', points: [0, 0, 50, 50], color: INKS.white }
  ],
  notes: [{ id: 'n1', x: 10, y: 20, text: 'Idee' }]
}
const page: WhiteboardPage = {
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
    expect(readWhiteboard(text)).toEqual({ board, page: { title: page.title } })
  })

  it('eine Seite mit einem absoluten Pfad verliert ihren Weg; ein alter Schlüssel fällt weg', () => {
    const kept = (path: string) => ({ kind: 'kept', view: { kind: 'page', page: { kind: 'worktree', path } } })
    const read = (view: unknown) =>
      readWhiteboard(
        change(textOf(board, { page }), (data) => {
          data.metadata.minimap.page = { key: 'C:/geheim', title: 'Seite', view } as { view: unknown }
        })
      )
    expect(read(kept('.claude/worktrees/a'))).toEqual({
      board,
      page: { title: 'Seite', view: kept('.claude/worktrees/a') }
    })
    for (const path of ['C:/projekte/a', '/home/a', '\\\\server\\a', '../a'])
      expect(read(kept(path)), path).toEqual({ board, page: { title: 'Seite' } })
    const contents = (worktree: string) => ({
      kind: 'contents',
      contents: [{ kind: 'worktreeFile', path: 'a.ts', worktree }]
    })
    expect(read(contents('wt/a'))).toHaveProperty('page.view', contents('wt/a'))
    expect(read(contents('/wt/a'))).not.toHaveProperty('page.view')
  })

  it('über den Grenzen ist es zu groß, statt etwas wegzulassen', () => {
    const note = (text: string) => ({ strokes: [], notes: [{ id: 'n', x: 0, y: 0, text }] })
    const line = Array.from({ length: BOARD_LIMITS.points / 2 }, () => 1)
    const long = (id: string): Stroke => ({ id, tool: 'pen', points: line, color: '#fff' })
    const dots = Array.from({ length: BOARD_LIMITS.strokes + 1 }, (_, at): Stroke => ({
      ...board.strokes[0]!,
      id: `${at}`
    }))
    const fits = [note('a'.repeat(BOARD_LIMITS.text)), { strokes: [long('a'), long('b')], notes: [] }]
    const over = [
      note('a'.repeat(BOARD_LIMITS.text + 1)),
      { strokes: [long('a'), long('b'), board.strokes[0]!], notes: [] },
      { strokes: dots, notes: [] }
    ]
    for (const one of fits) expect(readWhiteboard(textOf(one))).toEqual({ board: one })
    for (const one of over) expect(readWhiteboard(textOf(one))).toEqual({ reason: 'too-large' })
  })

  it('Datei und Vertrag nehmen dieselben Striche und Notizen an', () => {
    const strokes = [
      { id: 'a', tool: 'pen', points: [0, 0, 1, 1], color: 'red' },
      { id: 'b', tool: 'pen', points: [0, 0, 1], color: '#fff' },
      { id: 'c', tool: 'brush', points: [0, 0, 1, 1], color: '#fff' },
      { id: 'd', tool: 'arrow', points: [0, 0, 1, 1], color: '#ffff' }
    ]
    const inContract = strokes.filter((one) => v.is(boardSchema, { strokes: [one], notes: [] })).map(({ id }) => id)
    const text = change(textOf({ strokes: [], notes: [] }), (data) => (data.metadata.minimap.strokes = strokes))
    expect(readWhiteboard(text)).toMatchObject({ board: { strokes: [{ id: 'd' }] } })
    expect(inContract).toEqual(['d'])
  })
})
