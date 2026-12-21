import type { PrNode, MapNode } from '../../../shared/project-map'
import type { MapTexts } from '../../../shared/i18n/de/project-map'

export function numbered(node: MapNode) {
  if ((node.stage === 'ticket' || node.stage === 'pr') && node.number) return '#' + node.number + ' ' + node.title
  return node.title
}
export function timestamp(value: string, t: MapTexts) {
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return t.asOf(value)
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return t.noTime
  return t.asOf(date.toLocaleTimeString(t.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }))
}
export function prLabel(pr: PrNode, t: MapTexts) {
  return [pr.number ? '#' + pr.number : '', timestamp(pr.asOf, t)].filter(Boolean).join(' · ')
}
