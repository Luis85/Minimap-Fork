/**
 * Entwurf: der Systemkontext als eigenständiges Bild mit Titel, Stand und Legende. Nur Attribute, kein CSS, kein
 * Skript und kein Verweis, damit jeder Betrachter und jeder Konverter dasselbe zeichnet. Jeder Text ist maskiert.
 */
import type { C4ElementKind } from '@src/shared/interactions/c4/model'
import type { C4ResolvedView } from '@src/shared/interactions/c4/resolve'
import { LINE, TEXT, type ContextBox, type ContextEdge, type ContextLayout } from './kontext-layout'

export type Theme = 'hell' | 'dunkel'

/** Die Wörter aus dem Katalog (`interactions.architecture`). */
export interface ContextWords {
  viewKind: Readonly<Record<'context', string>>
  elementKind: Readonly<Record<C4ElementKind, string>>
  assumption: string
  legendLink: string
  revision(revision: string): string
}

// Dunkel sind es die Tokens der App; hell dieselben Rollen für Dokumente und Chats.
const COLORS = {
  hell: {
    page: '#ffffff',
    box: '#ffffff',
    line: '#68758a',
    text: '#1b2330',
    muted: '#566275',
    system: '#68758a',
    person: '#7450b0',
    focus: '#2457b8',
    focusFill: '#e9f0ff',
    assumption: '#794000'
  },
  dunkel: {
    page: '#13171d',
    box: '#1a1f27',
    line: '#8b9ab3',
    text: '#ebeff5',
    muted: '#a4afbf',
    system: '#8b9ab3',
    person: '#c6b0ec',
    focus: '#b7ceff',
    focusFill: '#23344e',
    assumption: '#f0bf78'
  }
} as const

const FONT = "'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif"
const PAD = 32
const HEAD = 72
const FOOT = 48

const escapeXml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

export function contextSvg(
  title: string,
  revision: string,
  shown: C4ResolvedView,
  layout: ContextLayout,
  words: ContextWords,
  theme: Theme
): string {
  const color = COLORS[theme]
  const elements = new Map(shown.elements.map(({ element }) => [element.id, element]))
  const text = (x: number, y: number, body: string, fill: string, size: number, more = '') =>
    `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}"${more}>${escapeXml(body)}</text>`

  const drawBox = (box: ContextBox): string => {
    const element = elements.get(box.id)
    if (!element) return ''
    const person = element.kind === 'person'
    const assumed = element.source === undefined
    const stroke = box.focus ? color.focus : person ? color.person : color.system
    const content = LINE.kind + box.label.length * LINE.label + 4 + box.description.length * LINE.body
    // Das System in der Mitte ist so hoch wie seine Nachbarschaft; sein Text steht darin mittig.
    const x = box.focus ? box.x + box.width / 2 : box.x + TEXT.padX
    const anchor = box.focus ? ' text-anchor="middle"' : ''
    let y = box.y + (box.height - content) / 2 + 13
    const parts = [
      `<g><title>${escapeXml(`${element.label}: ${element.description}`)}</title>`,
      `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" rx="${person ? 22 : 8}" fill="${box.focus ? color.focusFill : color.box}" stroke="${stroke}" stroke-width="${box.focus ? 2 : 1.5}"${assumed ? ' stroke-dasharray="6 4"' : ''}/>`,
      `<text x="${x}" y="${y}" font-size="${TEXT.kind}" fill="${person || box.focus ? stroke : color.muted}"${anchor}>${escapeXml(words.elementKind[element.kind])}${assumed ? `<tspan fill="${color.assumption}"> · ${escapeXml(words.assumption)}</tspan>` : ''}</text>`
    ]
    y += LINE.label
    for (const line of box.label) {
      parts.push(text(x, y, line, color.text, TEXT.label, ` font-weight="600"${anchor}`))
      y += LINE.label
    }
    for (const line of box.description) {
      parts.push(text(x, y, line, color.muted, TEXT.body, anchor))
      y += LINE.body
    }
    return [...parts, '</g>'].join('')
  }

  const drawLine = ({ points }: ContextEdge) =>
    `<polyline points="${points.map(([x, y]) => `${x},${y}`).join(' ')}" fill="none" stroke="${color.line}" stroke-width="1.5" stroke-linejoin="round" marker-end="url(#pfeil)"/>`

  const drawLabel = ({ label, upright, action, protocol }: ContextEdge): string => {
    const center = label.y + label.height / 2
    if (upright) {
      let y = center - ((action.length + protocol.length) * LINE.edge) / 2 + 13
      return [...action.map((line) => [line, color.text]), ...protocol.map((line) => [line, color.muted])]
        .map(([line = '', fill = '']) => {
          const drawn = text(label.x, y, line, fill, TEXT.edge)
          y += LINE.edge
          return drawn
        })
        .join('')
    }
    const x = label.x + label.width / 2
    const anchor = ' text-anchor="middle"'
    return [
      ...action.map((line, index) =>
        text(x, center - 8 - (action.length - 1 - index) * LINE.edge, line, color.text, TEXT.edge, anchor)
      ),
      ...protocol.map((line) => text(x, center + 18, line, color.muted, TEXT.edge, anchor))
    ].join('')
  }

  const width = Math.max(layout.width + 2 * PAD, 640)
  const height = layout.height + HEAD + FOOT + 2 * PAD
  const offset = (width - layout.width) / 2
  const assumed = shown.elements.some(({ element }) => element.source === undefined)
  const kinds = [...new Set(shown.elements.map(({ element }) => element.kind))]
  const swatch = (stroke: string, round: number, dash = '') =>
    `<rect y="-10" width="18" height="12" rx="${round}" fill="none" stroke="${stroke}" stroke-width="1.5"${dash}/>`
  const legend: { mark: string; label: string; width: number }[] = [
    ...kinds.map((kind) => ({
      mark: kind === 'person' ? swatch(color.person, 6) : swatch(color.system, 2),
      label: words.elementKind[kind],
      width: 96
    })),
    ...(assumed ? [{ mark: swatch(color.system, 2, ' stroke-dasharray="4 3"'), label: words.assumption, width: 108 }] : []),
    ...(shown.links.length
      ? [
          {
            mark: `<line x1="0" y1="-4" x2="18" y2="-4" stroke="${color.line}" stroke-width="1.5" marker-end="url(#pfeil)"/>`,
            label: words.legendLink,
            width: 220
          }
        ]
      : [])
  ]
  let legendX = PAD
  const drawnLegend = legend.map(({ mark, label, width: step }) => {
    const drawn = `<g transform="translate(${legendX} ${height - PAD})">${mark}${text(26, 0, label, color.muted, 12)}</g>`
    legendX += step
    return drawn
  })
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" font-family="${FONT}">`,
    `<title>${escapeXml(`${words.viewKind.context}: ${title}`)}</title>`,
    `<defs><marker id="pfeil" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${color.line}"/></marker></defs>`,
    `<rect width="${width}" height="${height}" fill="${color.page}"/>`,
    text(PAD, PAD + 20, title, color.text, 24, ' font-weight="600"'),
    text(PAD, PAD + 44, `${words.viewKind.context} · ${words.revision(revision)}`, color.muted, 13),
    `<g transform="translate(${offset} ${PAD + HEAD})">`,
    ...layout.edges.map(drawLine),
    ...layout.edges.map(drawLabel),
    ...layout.boxes.map(drawBox),
    '</g>',
    ...drawnLegend,
    '</svg>'
  ].join('')
}
