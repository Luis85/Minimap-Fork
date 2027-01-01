<script setup lang="ts">
/** Warum sich ein lange gedrückter Chat gerade nicht ziehen lässt, und der Weg dorthin (remote-control/224). */
import UButton from '@nuxt/ui/components/Button.vue'
import { X } from '@lucide/vue'
import type { Stuck } from '../../composables/use-chat-moves'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ why: Stuck }>()
defineEmits<{ close: []; sort: [] }>()
const t = useRemoteText()
</script>

<template>
  <div class="mx-3 my-1 flex items-center gap-1 rounded-lg bg-elevated py-1 pl-3">
    <span class="min-w-0 flex-1 text-sm wrap-anywhere" role="status">{{ t.chats.stuck[why] }}</span>
    <UButton v-if="why === 'sort'" class="flex-none" color="neutral" variant="outline" @click="$emit('sort')">{{
      t.chats.sorts.own
    }}</UButton>
    <UButton
      class="flex-none"
      :icon="X"
      color="neutral"
      variant="ghost"
      square
      :aria-label="t.close"
      @click="$emit('close')"
    />
  </div>
</template>
