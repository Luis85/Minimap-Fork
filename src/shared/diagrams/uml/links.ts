import type { CanvasNode, CanvasEdge } from '../../canvas/model'
import type { Link } from './model'
type Relation = Link['relation']
const dashed: Relation[] = ['dependency', 'realization', 'deployment', 'import', 'include', 'extend', 'reply']
const arrows: Partial<Record<Relation, string>> = {
  composition: 'diamond',
  aggregation: 'diamond-outline',
  generalization: 'triangle-outline',
  realization: 'triangle-outline',
  extension: 'triangle',
  call: 'triangle'
}
const annotations: Partial<Record<Relation, string>> = {
  deployment: 'deploy',
  import: 'import',
  include: 'include',
  extend: 'extend'
}

function sides(a: CanvasNode, b: CanvasNode): Pick<CanvasEdge, 'fromSide' | 'toSide'> {
  const dx = b.x + b.width / 2 - a.x - a.width / 2
  const dy = b.y + b.height / 2 - a.y - a.height / 2
  if (Math.abs(dx) >= Math.abs(dy))
    return dx >= 0 ? { fromSide: 'right', toSide: 'left' } : { fromSide: 'left', toSide: 'right' }
  return dy >= 0 ? { fromSide: 'bottom', toSide: 'top' } : { fromSide: 'top', toSide: 'bottom' }
}

export function linkEdge(a: CanvasNode, b: CanvasNode, link: Link, i: number, numbered = false): CanvasEdge {
  const r = link.relation
  const whole = r === 'aggregation' || r === 'composition'
  const tag = annotations[r]
  const label = [tag ? '«' + tag + '»' : '', link.label].filter(Boolean).join(' ')
  return {
    id: ':edge:' + i,
    fromNode: a.id,
    toNode: b.id,
    ...sides(a, b),
    fromEnd: whole ? 'arrow' : 'none',
    toEnd: whole || r === 'association' || r === 'connector' ? 'none' : 'arrow',
    ...(label && { label: numbered ? i + 1 + '. ' + label : label }),
    minimap: { kind: 'uml-' + r },
    styleAttributes: {
      arrow: arrows[r] ?? 'thin-triangle',
      path: dashed.includes(r) ? 'short-dashed' : 'solid',
      pathfindingMethod: 'direct'
    }
  }
}
