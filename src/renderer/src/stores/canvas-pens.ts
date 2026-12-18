/**
 * Die Zeichenwerkzeuge der Whiteboards (whiteboard-canvas/03, Spec Entscheidung 41): welches gilt
 * und was Stift, Pinsel und Textmarker je für sich eingestellt haben. Gilt für alle Boards des
 * Fensters bis zum Neuladen; ins Dokument kommt der Stil erst mit dem gezeichneten Strich.
 */
import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { STROKE_OPACITY, STROKE_WIDTH, type StrokeTool } from '../../../shared/canvas/strokes'
import { PEN_PRESETS, type PenStyle } from '../canvas/ink'

/** Ein Zeichenwerkzeug oder der Radierer. */
export type InkTool = StrokeTool | 'eraser'

const clamp = (value: number, range: { min: number; max: number }): number =>
  Math.min(range.max, Math.max(range.min, Math.round(value)))

export const useCanvasPensStore = defineStore('canvas-pens', () => {
  const tool = ref<InkTool>('pen')
  /** Das zuletzt gewählte Zeichenwerkzeug, zu dem der Radierer zurückkehrt. */
  const lastPen = ref<StrokeTool>('pen')
  const styles = reactive<Record<StrokeTool, PenStyle>>({
    pen: { ...PEN_PRESETS.pen },
    brush: { ...PEN_PRESETS.brush },
    marker: { ...PEN_PRESETS.marker }
  })
  /** Der Stil des gewählten Zeichenwerkzeugs; beim Radierer keiner. */
  const style = computed<PenStyle | undefined>(() => (tool.value === 'eraser' ? undefined : styles[tool.value]))

  function choose(next: InkTool): void {
    tool.value = next
    if (next !== 'eraser') lastPen.value = next
  }

  /** Wechselt zwischen Radierer und dem letzten Zeichenwerkzeug. */
  function toggleEraser(): void {
    choose(tool.value === 'eraser' ? lastPen.value : 'eraser')
  }

  /** Ändert den Stil des gewählten Werkzeugs; Dicke und Deckkraft bleiben in ihren Grenzen. */
  function change(patch: Partial<PenStyle>): void {
    if (tool.value === 'eraser') return
    const current = styles[tool.value]
    Object.assign(current, patch)
    current.width = clamp(current.width, STROKE_WIDTH)
    current.opacity = clamp(current.opacity, STROKE_OPACITY)
  }

  function reset(): void {
    if (tool.value !== 'eraser') styles[tool.value] = { ...PEN_PRESETS[tool.value] }
  }

  return { tool, lastPen, styles, style, choose, toggleEraser, change, reset }
})
