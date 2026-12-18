<script setup lang="ts">
/**
 * Die Freihandstriche über Karten, Bildern, Rahmen und Verbindungen (whiteboard-canvas/03, Spec
 * Entscheidung 41). Die Ebene lässt jeden Zeiger durch; gezeichnet wird über `use-canvas-ink.ts`.
 * Was die laufende Radiergeste trifft, ist bis zum Loslassen nur verborgen.
 */
import { computed } from 'vue'
import type { Stroke } from '../../../../shared/canvas/strokes'
import { inkShape, type InkShape } from '../../canvas/ink'
import type { LiveStroke } from '../../composables/use-canvas-ink'

const props = defineProps<{
  strokes: Stroke[]
  live: LiveStroke | undefined
  erased: ReadonlySet<string>
  transform: string
}>()

interface Drawn {
  key: string
  shape: InkShape
  color: string
  opacity: number
}

/** Ältere Striche ohne Farbe nehmen die gedämpfte Schriftfarbe. */
const FALLBACK = 'var(--muted)'

const drawn = computed<Drawn[]>(() => {
  const out = props.strokes
    .filter((stroke) => !props.erased.has(stroke.id))
    .map((stroke) => ({
      key: stroke.id,
      shape: inkShape(stroke.points, stroke),
      color: stroke.color ?? FALLBACK,
      opacity: stroke.opacity / 100
    }))
  const live = props.live
  if (live) {
    const { color, opacity } = live.style
    out.push({ key: 'live', shape: inkShape(live.points, live.style), color, opacity: opacity / 100 })
  }
  return out
})
</script>

<template>
  <svg class="ink-layer" aria-hidden="true">
    <g :transform="transform">
      <template v-for="item in drawn" :key="item.key">
        <circle
          v-if="item.shape.kind === 'dot'"
          :cx="item.shape.cx"
          :cy="item.shape.cy"
          :r="item.shape.r"
          :style="{ fill: item.color, opacity: item.opacity }"
        />
        <path
          v-else-if="item.shape.kind === 'area'"
          :d="item.shape.d"
          class="area"
          :style="{ fill: item.color, stroke: item.color, opacity: item.opacity }"
        />
        <path
          v-else
          :d="item.shape.d"
          class="line"
          :stroke-width="item.shape.width"
          :stroke-linecap="item.shape.cap"
          :style="{ stroke: item.color, opacity: item.opacity }"
        />
      </template>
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
  overflow: visible;
  pointer-events: none;
}

.line {
  fill: none;
  stroke-linejoin: round;
}

.area {
  stroke-width: 0.8;
  stroke-linejoin: round;
}
</style>
