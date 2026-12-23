/**
 * Die Szene: was ein Diagrammtyp zeichnen lässt, in Kästen, Grenzen, Linien und Lebenslinien, fertig angeordnet und
 * umgebrochen. Ein Typ rechnet nur diese Daten aus; Farben, Hervorhebung und SVG macht `scene-svg.ts` für alle gleich.
 */
import type { C4Point, C4Rect } from '../interactions/c4/route'

/** Die Rolle eines Kastens; das Farbschema gibt ihr die Farbe. */
export type SceneTone = 'focus' | 'person' | 'system' | 'inner'

export interface SceneBox extends C4Rect {
  id: string
  tone: SceneTone
  /** Die Art über dem Namen, etwa „Container“. */
  kind: string
  label: readonly string[]
  /** Die Technik unter dem Namen. */
  note?: string | undefined
  body: readonly string[]
  /** Ohne Beleg im Projekt: gestrichelt und mit dem Wort dafür. */
  assumed: boolean
  centered: boolean
  /** Der ganze Text für Vorlesehilfen, auch was der Kasten kürzt. */
  title: string
}

interface SceneGroup extends C4Rect {
  id: string
  label: string
  kind: string
}

export interface SceneLabel {
  /** Die freie Fläche der Beschriftung. */
  area: C4Rect
  action: readonly string[]
  protocol: readonly string[]
  /** Auf der Mitte einer Fläche mit Grund, über und unter einer waagerechten Linie oder neben einer senkrechten. */
  place: 'center' | 'around' | 'beside'
  /** Ein Grund unter dem Text, wo ihn andere Linien kreuzen. */
  backdrop: boolean
}

export interface SceneLine {
  /** Unter diesen IDs hebt der Fokus die Linie hervor. */
  ids: readonly string[]
  from: string
  to: string
  points: readonly C4Point[]
  label: SceneLabel
}

/** Die gestrichelte Lebenslinie eines Beteiligten im Ablauf. */
interface SceneGuide {
  id: string
  x: number
  top: number
  bottom: number
}

export interface Scene {
  width: number
  height: number
  boxes: readonly SceneBox[]
  groups: readonly SceneGroup[]
  lines: readonly SceneLine[]
  guides: readonly SceneGuide[]
}

/** Schriftgrößen und Innenabstand der Kästen. */
export const TEXT = { kind: 12, label: 16, body: 13, padX: 14, padY: 12 }
/** Zeilenhöhen zu `TEXT`; `edge` gilt für Beschriftungen der Linien. */
export const LINE = { kind: 18, label: 21, body: 18, edge: 17, gap: 4 }

/** Die Höhe des Textes in einem Kasten, ohne Innenabstand. */
export const boxTextHeight = (box: Pick<SceneBox, 'label' | 'note' | 'body'>): number =>
  LINE.kind +
  box.label.length * LINE.label +
  (box.note === undefined ? 0 : LINE.body) +
  LINE.gap +
  box.body.length * LINE.body
