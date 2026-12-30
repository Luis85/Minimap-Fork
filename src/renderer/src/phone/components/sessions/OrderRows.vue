<script setup lang="ts">
/** Eine Gruppe beim Ordnen (remote-control/210): je Gespräch eine Zeile mit Griff und zwei Knöpfen; nichts öffnet sich. */
import UButton from '@nuxt/ui/components/Button.vue'
import { useTemplateRef } from 'vue'
import { ChevronDown, ChevronUp, GripVertical } from '@lucide/vue'
import { stepSpot } from '../../composables/use-chat-moves'
import { useRemoteText } from '../../composables/use-remote-text'
import { useRowDrag } from '../../composables/use-row-drag'
import { stateWord } from '../../sessions/row-words'
import type { ChatTree } from '../../sessions/tree'
import { chatLooks } from '../../state-looks'
import StateWord from '../ui/StateWord.vue'

defineProps<{ trees: ChatTree[] }>()
const emit = defineEmits<{ hold: [on: boolean]; move: [from: number, to: number]; step: [from: number, by: -1 | 1] }>()
const t = useRemoteText()
const { drag, start, shiftOf } = useRowDrag(useTemplateRef('list'), {
  held: (on) => emit('hold', on),
  drop: (from, { gap }) => emit('move', from, gap)
})
</script>

<template>
  <ul ref="list" class="m-0 list-none p-0">
    <li
      v-for="({ root, front, members }, at) in trees"
      :key="root.id"
      class="flex min-h-14 items-center rounded-lg pl-3"
      :class="[
        drag?.from === at ? 'relative z-1 bg-accented ring-2 ring-primary' : 'bg-default',
        drag && drag.from !== at && 'motion-safe:transition-transform motion-safe:duration-150'
      ]"
      :style="{ transform: shiftOf(at) }"
    >
      <span class="min-w-0 flex-1 py-2">
        <span data-slot="row-title" class="line-clamp-2 text-[15px] leading-snug font-semibold wrap-anywhere">{{
          root.title
        }}</span>
        <span class="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-sm text-muted">
          <StateWord :look="chatLooks[front.status]" :text="stateWord(front, t)" />
          <span v-if="members.length > 1">{{ t.tree.branches(members.length - 1) }}</span>
        </span>
      </span>
      <UButton
        :id="stepSpot(root.id, -1)"
        class="flex-none"
        :icon="ChevronUp"
        color="neutral"
        variant="ghost"
        square
        :disabled="at === 0"
        :aria-label="t.chats.up(root.title)"
        @click="$emit('step', at, -1)"
      />
      <UButton
        :id="stepSpot(root.id, 1)"
        class="flex-none"
        :icon="ChevronDown"
        color="neutral"
        variant="ghost"
        square
        :disabled="at === trees.length - 1"
        :aria-label="t.chats.down(root.title)"
        @click="$emit('step', at, 1)"
      />
      <!-- Hier rollt der Finger nicht, er zieht. -->
      <span
        class="grid size-11 flex-none cursor-grab touch-none place-items-center text-muted select-none [-webkit-touch-callout:none]"
        data-grip
        aria-hidden="true"
        @pointerdown="start($event, at)"
        ><GripVertical class="size-5"
      /></span>
    </li>
  </ul>
</template>
