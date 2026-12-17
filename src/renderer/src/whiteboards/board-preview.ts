/**
 * Die Vorschau eines Boards auf seiner Kachel (whiteboards/03, Spec Entscheidung 2): aus dem
 * gelesenen Stand der Datei Rechtecke und Linien, eingepasst in die feste Fläche der Kachel.
 * Nur lesen: Die Vorschau parst den Text und rechnet, sie schreibt und lädt nichts nach.
 * Inhalte der Datei erscheinen nur als kurzer Text; Bilder, Links und Dateien sind Rechtecke.
 * Was nicht zu lesen ist, wird ein Fehler dieser einen Kachel (`problem`).
 */
import { parseCanvas } from '../../../shared/canvas/parse'
import type { CanvasNode, CanvasState } from '../../../shared/canvas/model'
import { presetColor } from '../canvas/colors'

/** Die Fläche der Vorschau in Pixeln (`viewBox`). */
export const PREVIEW_WIDTH = 340
export const PREVIEW_HEIGHT = 150

const PADDING = 14
/** Größer als die halbe Größe zeichnet die Vorschau ein Board nie, auch wenn es klein ist. */
const MAX_SCALE = 0.5
/** So viele Knoten und Kanten zeichnet die Vorschau höchstens. */
const MAX_NODES = 400
const MAX_EDGES = 400
/** Etwa so breit ist ein Zeichen der Beschriftung; darunter und unter dieser Höhe kein Text. */
const CHAR_WIDTH = 6.5
const MIN_LABEL_HEIGHT = 16
const MIN_LABEL_CHARS = 3

/** Warum eine Kachel keine Vorschau hat: Datei fehlt, außerhalb, nicht lesbar, zu groß, kein gültiges Canvas. */
export type PreviewProblem = 'missing' | 'outside' | 'unreadable' | 'tooLarge' | 'invalid'

export interface PreviewBox {
  key: string
  x: number
  y: number
  width: number
  height: number
  kind: CanvasNode['type']
  /** Eine Farbe des Boards (Preset oder Hex), sonst keine. */
  color?: string | undefined
  /** Gekürzt auf die Breite des Rechtecks; leer, wenn kein Text hineinpasst. */
  label: string
}

export interface PreviewLine {
  key: string
  x1: number
  y1: number
  x2: number
  y2: number
}

export type BoardPreview =
  | { kind: 'board'; boxes: PreviewBox[]; lines: PreviewLine[] }
  /** Ein gültiges Board ohne Knoten. */
  | { kind: 'blank' }
  | { kind: 'problem'; problem: PreviewProblem }

const KNOWN_TYPES: ReadonlySet<string> = new Set(['text', 'file', 'link', 'group'])

/** Ein Knoten, den die Vorschau zeichnen kann: bekannte Art und endliche Lage und Größe. */
const drawable = (node: CanvasNode): boolean =>
  KNOWN_TYPES.has(node.type) && [node.x, node.y, node.width, node.height].every(Number.isFinite)

/** Die erste Zeile mit Text, ohne Zeichen von Markdown am Anfang. */
function firstLine(text: string): string {
  for (const line of text.split(/\r?\n/)) {
    const plain = line
      .replace(/^\s*(?:#{1,6}\s+|[-*+]\s+(?:\[[ xX]\]\s+)?|>\s*|\d+[.)]\s+)/, '')
      .replace(/[*_`~]/g, '')
      .trim()
    if (plain !== '') return plain
  }
  return ''
}

/** Was ein Knoten als Text trägt: Text, Dateiname, Adresse ohne Schema oder Name der Gruppe. */
function labelOf(node: CanvasNode): string {
  if (node.type === 'text') return typeof node.text === 'string' ? firstLine(node.text) : ''
  if (node.type === 'file') return typeof node.file === 'string' ? (node.file.split('/').pop() ?? '') : ''
  if (node.type === 'link') return typeof node.url === 'string' ? node.url.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '') : ''
  return typeof node.label === 'string' ? node.label.trim() : ''
}

/** Kürzt den Text auf die Breite; passt kein Wort mehr hinein, keiner. */
export function fitLabel(text: string, width: number, height: number): string {
  if (height < MIN_LABEL_HEIGHT) return ''
  const room = Math.floor((width - 8) / CHAR_WIDTH)
  if (room < MIN_LABEL_CHARS) return ''
  return text.length > room ? `${text.slice(0, room - 1)}…` : text
}

interface Bounds {
  left: number
  top: number
  width: number
  height: number
}

function boundsOf(nodes: readonly CanvasNode[]): Bounds {
  const left = Math.min(...nodes.map((node) => node.x))
  const top = Math.min(...nodes.map((node) => node.y))
  const right = Math.max(...nodes.map((node) => node.x + Math.max(0, node.width)))
  const bottom = Math.max(...nodes.map((node) => node.y + Math.max(0, node.height)))
  return { left, top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) }
}

/** Gruppen zuerst, damit sie hinter ihren Knoten liegen. */
const behindFirst = (a: CanvasNode, b: CanvasNode): number => Number(b.type === 'group') - Number(a.type === 'group')

/** Die Vorschau eines gültigen Boards, eingepasst und mittig in der Fläche. */
function drawn(allNodes: readonly CanvasNode[], edges: readonly { fromNode: string; toNode: string }[]): BoardPreview {
  const nodes = allNodes.filter(drawable).slice(0, MAX_NODES)
  if (nodes.length === 0) return { kind: 'blank' }
  const bounds = boundsOf(nodes)
  const scale = Math.min(
    (PREVIEW_WIDTH - 2 * PADDING) / bounds.width,
    (PREVIEW_HEIGHT - 2 * PADDING) / bounds.height,
    MAX_SCALE
  )
  const offsetX = (PREVIEW_WIDTH - bounds.width * scale) / 2 - bounds.left * scale
  const offsetY = (PREVIEW_HEIGHT - bounds.height * scale) / 2 - bounds.top * scale
  const byId = new Map<string, PreviewBox>()
  const boxes = [...nodes].sort(behindFirst).map((node, index) => {
    const width = Math.max(1, node.width * scale)
    const height = Math.max(1, node.height * scale)
    const box: PreviewBox = {
      key: `${index}:${node.id}`,
      x: node.x * scale + offsetX,
      y: node.y * scale + offsetY,
      width,
      height,
      kind: node.type,
      color: presetColor(typeof node.color === 'string' ? node.color : undefined, 'dark'),
      label: fitLabel(labelOf(node), width, height)
    }
    byId.set(node.id, box)
    return box
  })
  const center = (box: PreviewBox) => [box.x + box.width / 2, box.y + box.height / 2] as const
  const lines: PreviewLine[] = []
  for (const [index, edge] of edges.slice(0, MAX_EDGES).entries()) {
    const from = byId.get(edge.fromNode)
    const to = byId.get(edge.toNode)
    if (!from || !to) continue
    const [x1, y1] = center(from)
    const [x2, y2] = center(to)
    lines.push({ key: `${index}`, x1, y1, x2, y2 })
  }
  return { kind: 'board', boxes, lines }
}

/** Die Vorschau aus dem gelesenen Stand einer Canvas-Datei. */
export function boardPreview(state: CanvasState): BoardPreview {
  if (state.kind === 'tooLarge') return { kind: 'problem', problem: 'tooLarge' }
  if (state.kind === 'unavailable') return { kind: 'problem', problem: state.reason }
  const parsed = parseCanvas(state.text)
  if (!parsed.ok) return { kind: 'problem', problem: 'invalid' }
  return drawn(parsed.file.doc.nodes, parsed.file.doc.edges)
}
