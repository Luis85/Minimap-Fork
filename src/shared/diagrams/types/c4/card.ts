/** Der Text eines Elements als Karte, gleich in allen C4-Szenen. */
import type { C4ElementKind } from '../../../interactions/c4/model'
import type { C4ResolvedElement } from '../../../interactions/c4/resolve'
import type { DiagramWords } from '../../diagram-type'
import { boxTextHeight, TEXT, type SceneBox, type SceneTone } from '../../scene'
import { wrapText } from '../../wrap-text'

/** Ein Kasten ohne Ort und Größe. */
export type Card = Omit<SceneBox, 'x' | 'y' | 'width' | 'height'>

const TONES: Partial<Record<C4ElementKind, SceneTone>> = {
  person: 'person',
  container: 'inner',
  component: 'inner',
  code: 'inner'
}

/** Die Karte zu einem Element; `room` nennt die Textbreite und die Zeilen für Name und Beschreibung. */
export function cardOf(
  { element, instanceOf }: Pick<C4ResolvedElement, 'element' | 'instanceOf'>,
  words: DiagramWords,
  room: { width: number; label: number; body: number }
): Card {
  const kind = words.elementKind[element.kind]
  const note = element.technology === undefined ? [] : wrapText(element.technology, room.width, TEXT.body, 1)
  return {
    id: element.id,
    tone: TONES[element.kind] ?? 'system',
    kind: instanceOf ? `${kind}: ${instanceOf.label}` : kind,
    label: wrapText(element.label, room.width, TEXT.label, room.label, true),
    ...(note[0] !== undefined && { note: note[0] }),
    body: wrapText(element.description, room.width, TEXT.body, room.body),
    assumed: element.source === undefined,
    centered: false,
    title: [element.label, element.technology, element.description, element.source]
      .filter((part) => part !== undefined)
      .join(' · ')
  }
}

export const cardHeight = (card: Card): number => 2 * TEXT.padY + boxTextHeight(card)
