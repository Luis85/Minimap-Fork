<script setup lang="ts">
/**
 * Die Vorschau auf einer Whiteboard-Kachel (whiteboards/03, Clickdummy `preview`): Papier mit
 * Punkten, darauf die Knoten als Rechtecke mit kurzem Text und die Kanten als Linien. Kann die
 * Kachel ihr Board nicht lesen, steht hier der Grund als Wort. Solange sie lädt, nur Papier.
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { PREVIEW_HEIGHT, PREVIEW_WIDTH, type BoardPreview } from '../../whiteboards/board-preview'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{ preview: BoardPreview | undefined }>()

const t = useMessages()
const viewBox = `0 0 ${PREVIEW_WIDTH} ${PREVIEW_HEIGHT}`
const drawing = computed(() => (props.preview?.kind === 'board' ? props.preview : undefined))
</script>

<template>
  <span v-if="preview?.kind === 'problem'" class="preview paper problem">
    <AppIcon name="warning" />
    <span>{{ t.whiteboards.problem[preview.problem] }}</span>
  </span>
  <svg v-else class="preview paper" :viewBox="viewBox" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
    <template v-if="drawing">
      <g class="lines">
        <line v-for="line in drawing.lines" :key="line.key" :x1="line.x1" :y1="line.y1" :x2="line.x2" :y2="line.y2" />
      </g>
      <g v-for="box in drawing.boxes" :key="box.key" :class="['box', box.kind]">
        <rect
          :x="box.x"
          :y="box.y"
          :width="box.width"
          :height="box.height"
          :rx="Math.min(4, box.width / 10)"
          :style="box.color ? { stroke: box.color } : undefined"
        />
        <text v-if="box.label" :x="box.x + 4" :y="box.kind === 'group' ? box.y - 3 : box.y + box.height / 2 + 4">
          {{ box.label }}
        </text>
      </g>
    </template>
  </svg>
</template>

<style scoped>
.preview {
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 150px;
  border-bottom: 1px solid var(--line);
}

.paper {
  background-color: var(--inset);
  background-image: radial-gradient(var(--line) 1px, transparent 1px);
  background-size: 14px 14px;
}

.problem {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--muted);
  font-size: var(--text-s);
}

.lines line {
  stroke: var(--muted);
  stroke-width: 1;
}

.box rect {
  fill: var(--surface);
  stroke: var(--muted);
  stroke-width: 1;
}

.box.group rect {
  fill: none;
  stroke-dasharray: 4 3;
}

.box text {
  fill: var(--text);
  font-size: 12px;
}
</style>
