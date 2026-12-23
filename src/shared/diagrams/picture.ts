/** Das fertige Bild: Titel, Stand, Zeichnung und Legende auf einer Fläche, als eigenständiges SVG. */
import type { DiagramProblem, DiagramWords } from './diagram-type'
import type { DiagramTarget } from './document'
import type { Scene } from './scene'
import { sceneSvg } from './scene-svg'
import { DIAGRAM_FONT, escapeXml, THEME_COLORS, type DiagramTheme } from './theme'
import { wrapText } from './wrap-text'

const PAD = 32
const MIN_WIDTH = 720
const TITLE = { size: 24, line: 31 }
const ABOUT = { size: 13, line: 20 }
const TEXT = { size: 15, line: 23 }
const LEGEND = { size: 12, line: 24, mark: 26, gap: 24 }

export interface Picture {
  svg: string
  width: number
  height: number
}

interface PictureOptions {
  words: DiagramWords
  theme: DiagramTheme
  revision: string
  /** Die Überschrift eines Schritts; ohne sie der Titel der Sicht. */
  title?: string
  /** Der Text eines Schritts, unter der Überschrift. */
  text?: string
}

/** Ein Zeichen und sein Wort je Art, Annahme und Verbindung, die in der Szene vorkommt. */
function legendOf(scene: Scene, words: DiagramWords, theme: DiagramTheme): { mark: string; label: string }[] {
  const color = THEME_COLORS[theme]
  const swatch = (stroke: string, round: number, more = '') =>
    `<rect y="-10" width="18" height="12" rx="${round}" fill="none" stroke="${stroke}" stroke-width="1.5"${more}/>`
  const kinds = new Map<string, string>()
  for (const { tone, kind } of scene.boxes) {
    // Das System in der Mitte ist von derselben Art wie die anderen; eine Instanz steht nur als Art da.
    const name = kind.split(':')[0] ?? kind
    if (!kinds.has(name))
      kinds.set(name, swatch(color.tone[tone === 'focus' ? 'system' : tone], tone === 'person' ? 6 : 2))
  }
  return [
    ...[...kinds].map(([label, mark]) => ({ mark, label })),
    ...(scene.boxes.some(({ assumed }) => assumed)
      ? [{ mark: swatch(color.tone.system, 2, ' stroke-dasharray="4 3"'), label: words.assumption }]
      : []),
    ...(scene.lines.length
      ? [
          {
            mark: `<line x1="0" y1="-4" x2="18" y2="-4" stroke="${color.line}" stroke-width="1.5" marker-end="url(#arrow)"/>`,
            label: words.legendLink
          }
        ]
      : [])
  ]
}

/** Ein Streifen des Bilds und die Höhe, die er braucht. */
interface Strip {
  svg: string
  height: number
}

/** Überschrift, Sicht mit Stand und der Text des Schritts. */
function headStrip(
  about: { title: string; line: string; text?: string | undefined },
  width: number,
  theme: DiagramTheme
): Strip {
  const color = THEME_COLORS[theme]
  const rows = [
    ...wrapText(about.title, width, TITLE.size, 3, true).map((body) => ({
      body,
      fill: color.text,
      ...TITLE,
      bold: true
    })),
    ...wrapText(about.line, width, ABOUT.size, 2).map((body) => ({ body, fill: color.muted, ...ABOUT, bold: false })),
    ...(about.text === undefined
      ? []
      : wrapText(about.text, Math.min(width, 900), TEXT.size, 16).map((body) => ({
          body,
          fill: color.text,
          ...TEXT,
          bold: false
        })))
  ]
  let y = 0
  const texts = rows.map(({ body, fill, size, line, bold }, index) => {
    // Etwas Luft vor der ersten Zeile des Textes.
    if (size === TEXT.size && rows[index - 1]?.size !== TEXT.size) y += 8
    const drawn = `<text y="${y + size}" fill="${fill}" font-size="${size}"${bold ? ' font-weight="600"' : ''}>${escapeXml(body)}</text>`
    y += line
    return drawn
  })
  return { svg: texts.join(''), height: y + 20 }
}

/** Die Legende, umgebrochen auf die Breite des Bilds. */
function legendStrip(scene: Scene, words: DiagramWords, width: number, theme: DiagramTheme): Strip {
  let [x, y] = [0, LEGEND.size]
  const entries = legendOf(scene, words, theme).map(({ mark, label }) => {
    const step = LEGEND.mark + label.length * LEGEND.size * 0.6 + LEGEND.gap
    if (x > 0 && x + step > width) {
      x = 0
      y += LEGEND.line
    }
    const word = `<text x="${LEGEND.mark}" fill="${THEME_COLORS[theme].muted}" font-size="${LEGEND.size}">${escapeXml(label)}</text>`
    const drawn = `<g transform="translate(${x} ${y})">${mark}${word}</g>`
    x += step
    return drawn
  })
  return { svg: entries.join(''), height: y - LEGEND.size + PAD }
}

/** Zeichnet eine Stelle eines Diagramms als Bild. */
export async function drawPicture(target: DiagramTarget, options: PictureOptions): Promise<Picture | DiagramProblem> {
  const { words, theme } = options
  const drawing = await target.diagram.draw(target.view.id, { words, theme })
  if ('reason' in drawing) return drawing
  const scene = 'scene' in drawing ? drawing.scene : undefined
  const size = 'scene' in drawing ? drawing.scene : drawing
  const body =
    'scene' in drawing
      ? sceneSvg(drawing.scene, { theme, focus: target.focus, assumption: words.assumption })
      : drawing.svg
  const width = Math.ceil(Math.max(size.width + 2 * PAD, MIN_WIDTH))
  const inner = width - 2 * PAD

  const title = options.title ?? drawing.title
  // Unter der Überschrift eines Schritts steht auch, welche Sicht er zeigt.
  const about = [drawing.subtitle, title === drawing.title ? '' : drawing.title, words.revision(options.revision)]
  const line = about.filter(Boolean).join(' · ')
  const head = headStrip({ title, line, text: options.text }, inner, theme)
  const legend = scene ? legendStrip(scene, words, inner, theme) : { svg: '', height: 0 }
  const bodyY = PAD + head.height
  const legendY = bodyY + size.height + PAD
  const height = Math.ceil(legendY + legend.height)
  const color = THEME_COLORS[theme]
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" font-family="${DIAGRAM_FONT}">`,
    `<title>${escapeXml(title)}</title>`,
    `<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${color.line}"/></marker></defs>`,
    `<rect width="${width}" height="${height}" fill="${color.page}"/>`,
    `<g transform="translate(${PAD} ${PAD})">${head.svg}</g>`,
    `<g transform="translate(${(width - size.width) / 2} ${bodyY})">${body}</g>`,
    `<g transform="translate(${PAD} ${legendY})">${legend.svg}</g>`,
    '</svg>'
  ].join('')
  return { svg, width, height }
}
