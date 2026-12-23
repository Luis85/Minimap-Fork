/**
 * Ein Whiteboard (app-whiteboards/02, Begriff in `GLOSSARY.md`): was über der App gezeichnet ist. Unveränderlich, jede
 * Funktion liefert das nächste. Koordinaten in CSS-Pixeln ab der linken oberen Ecke der Fläche unter der Titelzeile.
 */
import { newId } from '../canvas/edit'

export type StrokeTool = 'pen' | 'arrow'

export interface Stroke {
  readonly id: string
  readonly tool: StrokeTool
  /** x, y, x, y … */
  readonly points: readonly number[]
  readonly color: string
}

export interface Board {
  readonly strokes: readonly Stroke[]
}

/** Die Farben des Stifts. Sie sind Daten der Zeichnung, nicht der Gestaltung der App. */
export const INKS = { white: '#eef2fa', blue: '#97baff', yellow: '#ffd15c', red: '#ff747d' } as const

export const STROKE_WIDTH = 4

export const emptyBoard: Board = { strokes: [] }

export const isEmpty = (board: Board): boolean => board.strokes.length === 0

const freshId = (board: Board): string => newId(new Set(board.strokes.map(({ id }) => id)))

export function withStroke(board: Board, stroke: Omit<Stroke, 'id'>): Board {
  return { ...board, strokes: [...board.strokes, { id: freshId(board), ...stroke }] }
}
