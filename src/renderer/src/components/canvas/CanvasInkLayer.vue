<script setup lang="ts">
/**
 * Die Freihandstriche über Karten, Bildern, Rahmen und Verbindungen (whiteboard-canvas/03, Spec
 * Entscheidung 41). Die Ebene lässt jeden Zeiger durch; gezeichnet wird über `use-canvas-ink.ts`.
 * Was die laufende Radiergeste trifft, ist bis zum Loslassen nur verborgen, ein verschobener Strich nur versetzt.
 */
import { computed } from 'vue'
import type { Stroke } from '../../../../shared/canvas/strokes'
import type { LiveStroke, StrokeShift } from '../../composables/use-canvas-ink'
import CanvasInkShape from './CanvasInkShape.vue'

const props = defineProps<{
  strokes: Stroke[]
  live: LiveStroke | undefined
  erased: ReadonlySet<string>
  moving: StrokeShift | undefined
  transform: string
}>()

/** Ältere Striche ohne Farbe nehmen die gedämpfte Schriftfarbe. */
const FALLBACK = 'var(--muted)'

/** Ohne die getroffenen; der verschobene Strich steht schon an seinem neuen Ort. */
const visible = computed(() => {
  const shift = props.moving
  return props.strokes
    .filter((stroke) => !props.erased.has(stroke.id))
    .map((stroke) =>
      stroke.id === shift?.id
        ? { ...stroke, points: stroke.points.map((value, i) => value + (i % 2 === 0 ? shift.dx : shift.dy)) }
        : stroke
    )
})
</script>

<template>
  <svg class="ink-layer" aria-hidden="true">
    <g :transform="transform">
      <CanvasInkShape
        v-for="stroke in visible"
        :key="stroke.id"
        :points="stroke.points"
        :width="stroke.width"
        :tip="stroke.tip"
        :color="stroke.color ?? FALLBACK"
        :opacity="stroke.opacity"
      />
      <CanvasInkShape
        v-if="live"
        :points="live.points"
        :width="live.style.width"
        :tip="live.style.tip"
        :color="live.style.color"
        :opacity="live.style.opacity"
      />
    </g>
  </svg>
</template>

<style scoped>
/* Über Knoten und Kanten, unter den Leisten (z-index 10); nimmt nie den Zeiger. */
.ink-layer {
  position: absolute;
  inset: 0;
  z-index: 6;
  width: 100%;
  height: 100%;
  overflow: hidden;
  pointer-events: none;
}
</style>
