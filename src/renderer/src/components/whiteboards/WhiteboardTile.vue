<script setup lang="ts">
/**
 * Eine Kachel der Whiteboard-Übersicht (whiteboards/03, Clickdummy `tile`): Vorschau, Name und
 * darunter die Gruppe. Die Vorschau liest die Kachel erst, wenn sie ins Bild kommt. Kann sie ihr
 * Board nicht lesen, zeigt nur sie den Grund; die anderen Kacheln bleiben, wie sie sind.
 * Anheften und das Kachelmenü folgen in whiteboards/05 und 10.
 */
import { computed, useTemplateRef } from 'vue'
import type { WhiteboardScope } from '../../../../shared/contract/whiteboards'
import { useFirstSight } from '../../composables/use-first-sight'
import { useMessages } from '../../composables/use-i18n'
import { useWhiteboardPreviewsStore } from '../../stores/whiteboard-previews'
import WhiteboardPreview from './WhiteboardPreview.vue'

const props = defineProps<{
  scope: WhiteboardScope
  board: { id: string; path: string; name: string }
  /** Die Gruppe als Wort: ihr Name oder „Ohne Gruppe“. */
  group: string
}>()
const emit = defineEmits<{ open: [] }>()

const t = useMessages()
const previews = useWhiteboardPreviewsStore()
const tile = useTemplateRef<HTMLElement>('tile')

const source = () => ({ scope: props.scope, path: props.board.path })
useFirstSight(tile, () => previews.request(source()))

const preview = computed(() => previews.previewOf(source()))
const problem = computed(() =>
  preview.value?.kind === 'problem' ? t.value.whiteboards.problem[preview.value.problem] : undefined
)
const spoken = computed(() => [props.board.name, problem.value, props.group].filter(Boolean).join(' · '))
</script>

<template>
  <article ref="tile" class="board-tile" :class="{ broken: problem }" :data-id="board.id">
    <button type="button" class="tile-open" :title="board.name" :aria-label="spoken" @click="emit('open')">
      <WhiteboardPreview :preview="preview" />
      <span class="tile-name cut">{{ board.name }}</span>
      <span class="tile-meta cut">{{ group }}</span>
    </button>
  </article>
</template>

<style scoped>
.board-tile {
  position: relative;
  min-width: 0;
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.board-tile:hover {
  border-color: var(--muted);
}

.tile-open {
  display: block;
  width: 100%;
  padding: 0;
  color: inherit;
  text-align: left;
  background: none;
  border: 0;
  cursor: pointer;
}

.tile-open:focus-visible {
  outline-offset: -3px;
}

.tile-name,
.tile-meta {
  display: block;
  margin: 10px 12px 0;
  font-weight: 600;
  line-height: 20px;
}

.tile-meta {
  margin: 2px 12px 10px;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 400;
}

.cut {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
