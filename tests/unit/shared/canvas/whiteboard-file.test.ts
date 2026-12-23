import { describe, expect, it } from 'vitest'
import { parseCanvas } from '@src/shared/canvas/parse'
import { serializeCanvas } from '@src/shared/canvas/serialize'
import { INKS, type Board } from '@src/shared/whiteboard/board'
import { readWhiteboard, whiteboardText } from '@src/shared/whiteboard/file'

const board: Board = {
  strokes: [
    { id: 's1', tool: 'pen', points: [1, 2, 30, 40], color: INKS.red },
    { id: 's2', tool: 'arrow', points: [0, 0, 50, 50], color: INKS.white }
  ],
  notes: [{ id: 'n1', x: 10, y: 20, text: 'Idee' }]
}
const page = { key: '{"kind":"grid"}', title: 'Sessions' }

describe('Ein Whiteboard in der Canvas-Ansicht (app-whiteboards/05)', () => {
  it('eine verschobene Notiz kommt an, Striche, Pfeile und Seite bleiben', () => {
    const written = whiteboardText(board, { page })
    const parsed = parseCanvas('text' in written ? written.text : '')
    if (!parsed.ok) throw new Error('nicht lesbar')
    const { doc } = parsed.file
    expect(doc.nodes.map(({ type }) => type)).toEqual(['text'])
    const moved = { ...parsed.file, doc: { ...doc, nodes: doc.nodes.map((node) => ({ ...node, x: 99 })) } }
    expect(readWhiteboard(serializeCanvas(moved))).toEqual({
      board: { ...board, notes: [{ ...board.notes[0], x: 99 }] },
      page
    })
  })
})
