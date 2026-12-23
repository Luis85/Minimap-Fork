/** Die Sichten mit Grenzen (Container, Komponenten, Code, Landschaft, Deployment) im Layout der App (`layout.ts`). */
import { layoutC4View } from '../../../interactions/c4/layout'
import type { C4Model } from '../../../interactions/c4/model'
import type { C4ResolvedView } from '../../../interactions/c4/resolve'
import type { DiagramWords } from '../../diagram-type'
import { LINE, TEXT, type Scene } from '../../scene'
import { wrapText } from '../../wrap-text'
import { cardHeight, cardOf } from './card'

/** Die Szene einer Sicht mit Grenzen. */
export function tierScene(model: C4Model, shown: C4ResolvedView, words: DiagramWords): Scene {
  const layout = layoutC4View(model, shown)
  const resolved = new Map(shown.elements.map((item) => [item.element.id, item]))
  const elements = new Map(model.elements.map((element) => [element.id, element]))
  return {
    width: layout.width,
    height: layout.height,
    guides: [],
    groups: layout.groups.flatMap(({ id, x, y, width, height }) => {
      const element = elements.get(id)
      if (!element) return []
      const kind = words.elementKind[element.kind]
      const [label = ''] = wrapText(element.label, Math.max(60, width - 24 - kind.length * 8), TEXT.body, 1, true)
      return [{ id, x, y, width, height, label, kind }]
    }),
    boxes: layout.boxes.flatMap((box) => {
      const item = resolved.get(box.id)
      if (!item) return []
      const room = { width: box.width - 2 * TEXT.padX, label: 2 }
      // Die Kästen sind gleich hoch: Die Beschreibung bekommt die Zeilen, die Name und Technik übrig lassen.
      const free = box.height - cardHeight({ ...cardOf(item, words, { ...room, body: 1 }), body: [] })
      return [{ ...cardOf(item, words, { ...room, body: Math.max(1, Math.floor(free / LINE.body)) }), ...box }]
    }),
    lines: layout.edges.flatMap(({ index, from, to, points, label }) => {
      const relation = shown.links[index]?.relation
      if (!relation) return []
      return [
        {
          ids: [relation.id],
          from,
          to,
          points,
          label: {
            area: label,
            action: wrapText(relation.label, label.width - 8, TEXT.body, 2),
            protocol: wrapText(relation.protocol, label.width - 8, TEXT.body, 1),
            place: 'center',
            backdrop: true
          }
        }
      ]
    })
  }
}
