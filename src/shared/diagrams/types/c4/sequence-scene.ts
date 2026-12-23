/**
 * Der Ablauf: die Beteiligten nebeneinander mit ihren Lebenslinien, die Schritte untereinander. So liest sich die
 * Reihenfolge von oben nach unten; im Layout der übrigen Sichten stünde sie nur als Nummer an den Linien.
 */
import type { C4ResolvedView } from '../../../interactions/c4/resolve'
import type { C4Point } from '../../../interactions/c4/route'
import type { DiagramWords } from '../../diagram-type'
import { LINE, TEXT, type Scene, type SceneLine } from '../../scene'
import { wrapText } from '../../wrap-text'
import { cardHeight, cardOf } from './card'

const BOX = 212
const COLUMN = 272
const MARGIN = 2
const STEP_GAP = 28
const LOOP = { width: 36, height: 28 }

/** Unter dieser ID nennt der Fokus genau einen Schritt, auch wenn sich seine Beziehung wiederholt. */
export const stepId = (step: number): string => `step:${step}`

/** Die Szene eines Ablaufs. */
export function sequenceScene(shown: C4ResolvedView, words: DiagramWords): Scene {
  const cards = shown.elements.map((item) => cardOf(item, words, { width: BOX - 2 * TEXT.padX, label: 2, body: 2 }))
  const height = Math.max(...cards.map(cardHeight))
  const boxes = cards.map((card, index) => ({ ...card, x: MARGIN + index * COLUMN, y: MARGIN, width: BOX, height }))
  const names = new Map(shown.elements.map(({ element }) => [element.id, element.label]))
  const middleOf = new Map(boxes.map((box) => [box.id, box.x + BOX / 2]))
  const top = MARGIN + height
  let y = top
  let width = 2 * MARGIN + (boxes.length - 1) * COLUMN + BOX
  const lines = shown.links.flatMap(({ relation, step = 0 }): SceneLine[] => {
    const [from, to] = [middleOf.get(relation.from), middleOf.get(relation.to)]
    if (from === undefined || to === undefined) return []
    const own = from === to
    const room = own ? COLUMN - LOOP.width - 24 : Math.abs(to - from) - 24
    const action = wrapText(words.stepped(step, relation.label), room, TEXT.body, 2)
    const protocol = wrapText(relation.protocol, room, TEXT.body, 1)
    const textHeight = (action.length + protocol.length) * LINE.edge
    y += STEP_GAP + textHeight
    const area = own
      ? { x: from + LOOP.width + 8, y: y - textHeight, width: room, height: textHeight }
      : { x: Math.min(from, to) + 12, y: y - textHeight - 5, width: room, height: textHeight }
    if (own) width = Math.max(width, area.x + room + MARGIN)
    const points: C4Point[] = own
      ? [
          [from, y - LOOP.height],
          [from + LOOP.width, y - LOOP.height],
          [from + LOOP.width, y],
          [from, y]
        ]
      : [
          [from, y],
          [to, y]
        ]
    const label = { area, action, protocol, place: own ? ('beside' as const) : ('center' as const), backdrop: true }
    const [start, end] = [names.get(relation.from) ?? '', names.get(relation.to) ?? '']
    const title = words.stepped(step, words.link(start, end, relation.label, relation.protocol))
    return [{ ids: [relation.id, stepId(step)], from: relation.from, to: relation.to, points, title, label }]
  })
  const bottom = y + STEP_GAP
  return {
    width,
    height: bottom + MARGIN,
    boxes,
    groups: [],
    lines,
    guides: boxes.map(({ id, x }) => ({ id, x: x + BOX / 2, top, bottom }))
  }
}
