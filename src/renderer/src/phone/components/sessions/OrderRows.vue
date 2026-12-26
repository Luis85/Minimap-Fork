<script setup lang="ts">
/** Eine Gruppe beim Ordnen (remote-control/210): je Gespräch eine Zeile mit Griff und zwei Knöpfen; nichts öffnet sich. */
import { useTemplateRef } from 'vue'
import { ChevronDown, ChevronUp, GripVertical } from '@lucide/vue'
import { statusClass } from '../../../sessions/status'
import { stepSpot } from '../../composables/use-chat-moves'
import { useRemoteText } from '../../composables/use-remote-text'
import { useRowDrag } from '../../composables/use-row-drag'
import { stateWord } from '../../sessions/row-words'
import type { ChatTree } from '../../sessions/tree'

defineProps<{ trees: ChatTree[] }>()
const emit = defineEmits<{ hold: [on: boolean]; move: [from: number, to: number]; step: [from: number, by: -1 | 1] }>()
const t = useRemoteText()
const { drag, start, shiftOf } = useRowDrag(useTemplateRef('list'), {
  held: (on) => emit('hold', on),
  drop: (from, to) => emit('move', from, to)
})
</script>

<template>
  <ul ref="list" class="rows" :class="{ dragging: drag }">
    <li
      v-for="({ root, front, members }, at) in trees"
      :key="root.id"
      :class="{ held: drag?.from === at }"
      :style="{ transform: shiftOf(at) }"
    >
      <span class="words">
        <span class="row-title">{{ root.title }}</span>
        <span class="row-meta">
          <span class="status-label" :class="statusClass(front.status)"
            ><span class="status-dot" /><span class="status-word">{{ stateWord(front, t) }}</span></span
          >
          <span v-if="members.length > 1">{{ t.tree.branches(members.length - 1) }}</span>
        </span>
      </span>
      <button
        :id="stepSpot(root.id, -1)"
        type="button"
        class="icon-button"
        :disabled="at === 0"
        :aria-label="t.chats.up(root.title)"
        @click="$emit('step', at, -1)"
      >
        <ChevronUp :size="18" aria-hidden="true" />
      </button>
      <button
        :id="stepSpot(root.id, 1)"
        type="button"
        class="icon-button"
        :disabled="at === trees.length - 1"
        :aria-label="t.chats.down(root.title)"
        @click="$emit('step', at, 1)"
      >
        <ChevronDown :size="18" aria-hidden="true" />
      </button>
      <span class="grip" data-grip aria-hidden="true" @pointerdown="start($event, at)"
        ><GripVertical :size="18"
      /></span>
    </li>
  </ul>
</template>

<style scoped>
li {
  display: flex;
  align-items: center;
  background: var(--base);
}

.words {
  flex: 1;
  min-width: 0;
  padding: 11px 0;
}

.icon-button {
  flex: none;
  color: var(--muted);
  border: 0;
}

li .icon-button,
li .icon-button:hover:not(:disabled) {
  background: transparent;
}

/* Hier rollt der Finger nicht, er zieht. */
.grip {
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-right: -12px;
  color: var(--muted);
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-touch-callout: none;
}

.held {
  position: relative;
  z-index: 1;
  padding: 0 8px;
  margin: 0 -8px;
  background: var(--hover);
  border-radius: var(--radius-m);
}

@media (prefers-reduced-motion: no-preference) {
  .dragging > li:not(.held) {
    transition: transform 150ms ease-out;
  }
}
</style>
