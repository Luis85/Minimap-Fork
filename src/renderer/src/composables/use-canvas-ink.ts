/**
 * Zeichnen und Radieren auf einem Whiteboard (whiteboard-canvas/03, Spec Entscheidung 41). Im
 * Zeichenmodus nimmt die Fläche den Zeiger vor Vue Flow (Erfassen am Element der Fläche); das Rad
 * zoomt weiter, die mittlere Taste verschiebt. Ein Strich und eine ganze Radiergeste sind je ein
 * Schritt im Verlauf und erst beim Loslassen im Dokument: Escape, Abbruch durch das System oder
 * verlorener Zeiger hinterlassen nichts. Außerhalb des Zeichenmodus lassen die Striche alles durch.
 */
import type { VueFlowInstance } from '@xyflow/vue'
import { computed, ref, shallowRef, watch, type ComputedRef, type Ref, type ShallowRef } from 'vue'
import { extensionWritable } from '../../../shared/canvas/minimap-extension'
import type { CanvasDoc } from '../../../shared/canvas/model'
import { addStroke, removeStrokes, strokesOf, type StrokeTool } from '../../../shared/canvas/strokes'
import { erasedBy, farEnough, type PenStyle } from '../canvas/ink'
import { keyBelongsHere } from '../canvas/interaction'
import { useCanvasPensStore, type InkTool } from '../stores/canvas-pens'
import { isTypingTarget } from '../util/typing-target'
import { useWindowKey } from './use-window-key'

interface InkDeps {
  canvas: {
    doc: ShallowRef<CanvasDoc | undefined>
    apply: (change: (doc: CanvasDoc) => CanvasDoc) => void
    canEdit: ComputedRef<boolean>
  }
  flow: Pick<VueFlowInstance, 'viewport' | 'screenToFlowPosition'>
  surface: () => HTMLElement | undefined
  /** Das Element der Ansicht: Tasten gelten nur, wenn der Fokus darin oder nirgends liegt. */
  root: () => HTMLElement | undefined
  active: () => boolean
  /** Nur ein Board der Bibliothek hat Werkzeuge; sonst zeigt die Ansicht die Striche nur. */
  tools: boolean
  clearSelection: () => void
  addSticky: () => void
}

/** Ein laufender Strich: Punkte in Canvas-Koordinaten und der Stil beim Ansetzen. */
export interface LiveStroke {
  tool: StrokeTool
  style: PenStyle
  points: number[]
}

/** In Bildschirmpunkten: so dicht nimmt der Stift Punkte auf, so fein tastet der Radierer, so viel Spielraum hat er. */
const MIN_STEP_PX = 1.5
const ERASE_STEP_PX = 2
const ERASE_SLACK_PX = 4

type Point = [number, number]

export function useCanvasInk(deps: InkDeps) {
  const pens = useCanvasPensStore()
  const drawing = ref(false)
  const paletteOpen = ref(false)
  const live = shallowRef<LiveStroke>()
  /** Was die laufende Radiergeste schon getroffen hat; erst beim Loslassen fort. */
  const erased: Ref<ReadonlySet<string>> = shallowRef(new Set())
  let gesture: { pointer: number; last: Point } | undefined

  const strokes = computed(() => (deps.canvas.doc.value ? strokesOf(deps.canvas.doc.value) : []))
  /** Ob gezeichnet werden darf: bearbeitbar und keine neuere Erweiterung im Board. */
  const writable = computed(
    () => deps.canvas.canEdit.value && !!deps.canvas.doc.value && extensionWritable(deps.canvas.doc.value)
  )
  const zoom = (): number => deps.flow.viewport.value.zoom || 1

  /** Schaltet den Zeichenmodus mit einem Werkzeug ein; `false`, wenn nicht gezeichnet werden darf. */
  function start(tool?: InkTool): boolean {
    if (!deps.tools || !writable.value) return false
    if (tool) pens.choose(tool)
    deps.clearSelection()
    drawing.value = true
    return true
  }

  function finish(): void {
    cancel()
    drawing.value = false
    paletteOpen.value = false
  }

  function cancel(): void {
    gesture = undefined
    live.value = undefined
    erased.value = new Set()
  }

  watch(writable, (can) => {
    if (!can) finish()
  })

  function toFlow(event: PointerEvent): Point {
    const { x, y } = deps.flow.screenToFlowPosition({ x: event.clientX, y: event.clientY })
    return [x, y]
  }

  function erase(from: Point, to: Point): void {
    const scale = zoom()
    const hit = erasedBy(strokes.value, from, to, {
      step: ERASE_STEP_PX / scale,
      slack: ERASE_SLACK_PX / scale,
      skip: erased.value
    })
    if (hit.length > 0) erased.value = new Set([...erased.value, ...hit])
  }

  /** Nur auf der Fläche selbst, nicht auf Leisten und Paletten darüber. */
  const onCanvas = (event: Event): boolean =>
    event.target instanceof Element && !!event.target.closest('.vue-flow') && !event.target.closest('.canvas-bars')

  function onPointerDown(event: PointerEvent): void {
    if (!drawing.value || event.button !== 0 || !onCanvas(event)) return
    event.preventDefault()
    event.stopPropagation()
    paletteOpen.value = false
    if (!writable.value) return
    const point = toFlow(event)
    gesture = { pointer: event.pointerId, last: point }
    deps.surface()?.setPointerCapture?.(event.pointerId)
    const style = pens.style
    if (style && pens.tool !== 'eraser') live.value = { tool: pens.tool, style: { ...style }, points: point }
    else erase(point, point)
  }

  function onPointerMove(event: PointerEvent): void {
    if (!gesture || event.pointerId !== gesture.pointer) return
    const point = toFlow(event)
    const current = live.value
    if (current) {
      if (farEnough(current.points, point, MIN_STEP_PX / zoom()))
        live.value = { ...current, points: [...current.points, ...point] }
    } else erase(gesture.last, point)
    gesture.last = point
  }

  function onPointerUp(event: PointerEvent): void {
    if (!gesture || event.pointerId !== gesture.pointer) return
    onPointerMove(event)
    const stroke = live.value
    const gone = [...erased.value]
    cancel()
    if (stroke)
      deps.canvas.apply((d) => addStroke(d, { ...stroke.style, tool: stroke.tool, points: stroke.points }).doc)
    else if (gone.length > 0) deps.canvas.apply((d) => removeStrokes(d, gone))
  }

  function onPointerCancel(event: PointerEvent): void {
    if (gesture && event.pointerId === gesture.pointer) cancel()
  }

  /** Im Zeichenmodus legt ein Doppelklick keinen Text an und kein Klick wählt etwas. */
  function swallow(event: Event): void {
    if (drawing.value && onCanvas(event)) event.stopPropagation()
  }

  const listeners: [string, (event: never) => void][] = [
    ['pointerdown', onPointerDown],
    ['pointermove', onPointerMove],
    ['pointerup', onPointerUp],
    ['pointercancel', onPointerCancel],
    ['lostpointercapture', onPointerCancel],
    ['mousedown', swallow],
    ['click', swallow],
    ['dblclick', swallow]
  ]
  watch(
    deps.surface,
    (element, _previous, onCleanup) => {
      if (!element) return
      for (const [type, listener] of listeners) element.addEventListener(type, listener as EventListener, true)
      onCleanup(() => {
        for (const [type, listener] of listeners) element.removeEventListener(type, listener as EventListener, true)
      })
    },
    { immediate: true, flush: 'post' }
  )

  // --- Tasten ---
  function ownsKey(event: KeyboardEvent): boolean {
    const element = deps.root()
    if (event.defaultPrevented || !deps.tools || !deps.active() || !element) return false
    if (isTypingTarget(event.target as HTMLElement | null)) return false
    return keyBelongsHere(event.target, document.body, element.parentElement ?? element)
  }

  /** Escape: erst die laufende Geste, dann die Palette, dann der Zeichenmodus. */
  function escape(): boolean {
    if (gesture) cancel()
    else if (paletteOpen.value) paletteOpen.value = false
    else if (drawing.value) finish()
    else return false
    return true
  }

  /** Buchstaben ohne Zusatztaste; `false`: Die Taste gehört jemand anderem. */
  const LETTERS: Record<string, () => boolean> = {
    p: () => start(pens.lastPen),
    e: () => start('eraser'),
    n: () => {
      finish()
      deps.addSticky()
      return true
    },
    v: () => {
      if (!drawing.value) return false
      finish()
      return true
    }
  }

  function handled(event: KeyboardEvent): boolean {
    if (event.key === 'Escape') return escape()
    if (event.ctrlKey || event.metaKey || event.altKey || !writable.value) return false
    return LETTERS[event.key.toLowerCase()]?.() ?? false
  }

  function onKeydown(event: KeyboardEvent): void {
    if (!ownsKey(event) || !handled(event)) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  useWindowKey(onKeydown, { capture: true })

  /** Der Ausschnitt als Transformation der Ebene, damit die Striche Verschieben und Zoom folgen. */
  const transform = computed(() => {
    const { x, y, zoom: scale } = deps.flow.viewport.value
    return `translate(${x} ${y}) scale(${scale})`
  })

  return { pens, drawing, paletteOpen, live, erased, strokes, writable, transform, start, finish, cancel }
}
