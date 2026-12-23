/**
 * Zeichnet eine Szene als SVG-Inhalt. Nur Attribute, kein CSS, kein Skript und kein Verweis nach außen, damit jeder
 * Betrachter und jeder Konverter dasselbe zeigt. Jeder Text ist maskiert.
 *
 * Der Fokus hebt Teile hervor, indem er die übrigen zurücknimmt; die Anordnung bleibt gleich, damit der Leser einer
 * Story sich von Schritt zu Schritt nicht neu zurechtfinden muss.
 */
import { boxTextHeight, LINE, TEXT, type Scene, type SceneBox, type SceneLabel, type SceneLine } from './scene'
import { escapeXml, THEME_COLORS, type DiagramTheme } from './theme'
import { textWidth } from './wrap-text'

const FAINT = 0.28

/** Was hervorgehoben ist: die genannten Teile und die Enden genannter Linien. */
function strongIn(scene: Scene, focus: readonly string[]) {
  const named = new Set(focus)
  const isNamed = (line: SceneLine) => line.ids.some((id) => named.has(id))
  const boxes = new Set([...named, ...scene.lines.filter(isNamed).flatMap(({ from, to }) => [from, to])])
  return {
    box: (id: string) => !named.size || boxes.has(id),
    line: (line: SceneLine) => !named.size || isNamed(line) || (named.has(line.from) && named.has(line.to))
  }
}

/** Der Inhalt eines `<svg>` für `scene`; `assumption` ist das Wort für eine Angabe ohne Beleg. */
export function sceneSvg(
  scene: Scene,
  { theme, focus, assumption }: { theme: DiagramTheme; focus: readonly string[]; assumption: string }
): string {
  const color = THEME_COLORS[theme]
  const strong = strongIn(scene, focus)
  const text = (x: number, y: number, body: string, fill: string, size: number, more = '') =>
    `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}"${more}>${escapeXml(body)}</text>`
  const shown = (isStrong: boolean, content: string) =>
    isStrong ? `<g>${content}</g>` : `<g opacity="${FAINT}">${content}</g>`

  function drawBox(box: SceneBox): string {
    const tone = color.tone[box.tone]
    const main = box.tone === 'focus'
    const x = box.centered ? box.x + box.width / 2 : box.x + TEXT.padX
    const anchor = box.centered ? ' text-anchor="middle"' : ''
    let y = box.y + (box.height - boxTextHeight(box)) / 2 + 13
    const mark = box.assumed ? `<tspan fill="${color.assumption}"> · ${escapeXml(assumption)}</tspan>` : ''
    const parts = [
      `<title>${escapeXml(box.title)}</title>`,
      `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" rx="${box.tone === 'person' ? 22 : 8}" fill="${main ? color.focusFill : color.box}" stroke="${tone}" stroke-width="${main ? 2 : 1.5}"${box.assumed ? ' stroke-dasharray="6 4"' : ''}/>`,
      `<text x="${x}" y="${y}" fill="${box.tone === 'system' ? color.muted : tone}" font-size="${TEXT.kind}"${anchor}>${escapeXml(box.kind)}${mark}</text>`
    ]
    y += LINE.label
    for (const line of box.label) {
      parts.push(text(x, y, line, color.text, TEXT.label, ` font-weight="600"${anchor}`))
      y += LINE.label
    }
    for (const line of [...(box.note === undefined ? [] : [box.note]), ...box.body]) {
      parts.push(text(x, y, line, color.muted, TEXT.body, anchor))
      y += LINE.body
    }
    return shown(strong.box(box.id), parts.join(''))
  }

  function drawLabel({ area, action, protocol, place }: SceneLabel): string {
    const middle = area.y + area.height / 2
    const x = place === 'beside' ? area.x : area.x + area.width / 2
    const anchor = place === 'beside' ? '' : ' text-anchor="middle"'
    const rows = [
      ...action.map((body) => ({ body, fill: color.text })),
      ...protocol.map((body) => ({ body, fill: color.muted }))
    ]
    // Um die Linie herum: Die Aktion endet knapp über ihr, das Protokoll beginnt darunter.
    const first = middle - (rows.length * LINE.edge) / 2 + 13
    const yOf = (index: number) => {
      if (place !== 'around') return first + index * LINE.edge
      return index < action.length ? middle - 8 - (action.length - 1 - index) * LINE.edge : middle + 18
    }
    return rows.map(({ body, fill }, index) => text(x, yOf(index), body, fill, TEXT.body, anchor)).join('')
  }

  // Nur so breit wie der Text, damit von der Linie möglichst viel stehen bleibt; nie blass, sonst schiene sie durch.
  function drawBackdrop({ area, action, protocol, place, backdrop }: SceneLabel): string {
    if (!backdrop) return ''
    const rows = [...action, ...protocol]
    const width = Math.min(area.width, Math.max(...rows.map((row) => textWidth(row, TEXT.body))) + 8)
    const height = rows.length * LINE.edge + 2
    const x = place === 'beside' ? area.x - 4 : area.x + (area.width - width) / 2
    return `<rect x="${x}" y="${area.y + (area.height - height) / 2}" width="${width}" height="${height}" fill="${color.page}"/>`
  }

  const drawLine = (line: SceneLine) =>
    shown(
      strong.line(line),
      `<polyline points="${line.points.map(([x, y]) => `${x},${y}`).join(' ')}" fill="none" stroke="${color.line}" stroke-width="1.5" stroke-linejoin="round" marker-end="url(#arrow)"/>`
    )

  return [
    ...scene.groups.map(
      (group) =>
        `<rect x="${group.x}" y="${group.y}" width="${group.width}" height="${group.height}" rx="8" fill="none" stroke="${color.line}" stroke-dasharray="3 4"/>` +
        `<text x="${group.x + 12}" y="${group.y + 19}" fill="${color.text}" font-size="${TEXT.body}" font-weight="600">${escapeXml(group.label)}<tspan fill="${color.muted}" font-weight="400"> · ${escapeXml(group.kind)}</tspan></text>`
    ),
    ...scene.guides.map((guide) =>
      shown(
        strong.box(guide.id),
        `<line x1="${guide.x}" y1="${guide.top}" x2="${guide.x}" y2="${guide.bottom}" stroke="${color.line}" stroke-dasharray="3 5"/>`
      )
    ),
    ...(scene.guides.length ? [] : scene.lines.map(drawLine)),
    ...scene.lines.map(({ label }) => drawBackdrop(label)),
    ...scene.lines.map((line) => shown(strong.line(line), drawLabel(line.label))),
    // Im Ablauf liegt die Linie über dem Grund der Beschriftungen, sonst darunter.
    ...(scene.guides.length ? scene.lines.map(drawLine) : []),
    ...scene.boxes.map(drawBox)
  ].join('')
}
