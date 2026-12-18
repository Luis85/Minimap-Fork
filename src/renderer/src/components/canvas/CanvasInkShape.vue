<script setup lang="ts">
/** Ein Strich als SVG: Punkt, Linie oder Fläche aus `inkShape` (whiteboard-canvas/03). */
import { computed } from 'vue'
import { inkShape } from '../../canvas/ink'
import type { StrokeTip } from '../../../../shared/canvas/strokes'

const props = defineProps<{
  points: readonly number[]
  width: number
  tip: StrokeTip
  color: string
  opacity: number
}>()

const shape = computed(() => inkShape(props.points, props))
/** Deckkraft in Prozent wie im Dokument. */
const paint = computed(() => ({ color: props.color, opacity: props.opacity / 100 }))
</script>

<template>
  <circle
    v-if="shape.kind === 'dot'"
    :cx="shape.cx"
    :cy="shape.cy"
    :r="shape.r"
    :style="{ fill: paint.color, opacity: paint.opacity }"
  />
  <path
    v-else-if="shape.kind === 'area'"
    :d="shape.d"
    class="area"
    :style="{ fill: paint.color, stroke: paint.color, opacity: paint.opacity }"
  />
  <path
    v-else
    :d="shape.d"
    class="line"
    :stroke-width="shape.width"
    :stroke-linecap="shape.cap"
    :style="{ stroke: paint.color, opacity: paint.opacity }"
  />
</template>

<style scoped>
.line {
  fill: none;
  stroke-linejoin: round;
}

.area {
  stroke-width: 0.8;
  stroke-linejoin: round;
}
</style>
