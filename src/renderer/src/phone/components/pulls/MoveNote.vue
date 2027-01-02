<script setup lang="ts">
/** Was nach dem Umstellen gilt, mit dem Weg zurück (remote-control/318). Bleibt stehen, bis jemand es schließt oder weiter umstellt. */
import UButton from '@nuxt/ui/components/Button.vue'
import { X } from '@lucide/vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ text: string; undoable: boolean }>()
defineEmits<{ undo: []; close: [] }>()
const t = useRemoteText()
</script>

<template>
  <div class="mx-3 my-1 flex items-center gap-1 rounded-lg bg-elevated py-1 pl-3">
    <span class="line-clamp-4 min-w-0 flex-1 text-sm wrap-anywhere" role="status">{{ text }}</span>
    <UButton v-if="undoable" class="flex-none" color="neutral" variant="outline" @click="$emit('undo')">{{
      t.pulls.order.undo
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
