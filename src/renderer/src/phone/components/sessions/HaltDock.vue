<script setup lang="ts">
/** Die Rückfrage beim Unterbrechen, solange eine Nachricht wartet: welche danach abgeht, und wie man sie zurücknimmt. */
import UButton from '@nuxt/ui/components/Button.vue'
import type { RemoteQueued } from '../../../../../shared/remote'
import { useRemoteText } from '../../composables/use-remote-text'
import ConfirmDock from './ConfirmDock.vue'

defineProps<{ message: RemoteQueued['messages'][number]; locked: boolean }>()
defineEmits<{ confirm: []; cancel: []; withdraw: [] }>()
const t = useRemoteText()
</script>

<template>
  <ConfirmDock
    :question="t.waiting.after"
    :action="t.interruptRun"
    :locked="locked"
    @confirm="$emit('confirm')"
    @cancel="$emit('cancel')"
  >
    <div class="next">
      <span class="truncate text-muted">{{ message.text }}</span>
      <UButton class="flex-none" color="neutral" variant="ghost" :disabled="locked" @click="$emit('withdraw')">
        {{ t.waiting.withdraw }}
      </UButton>
    </div>
  </ConfirmDock>
</template>

<style scoped>
.next {
  display: flex;
  flex: 1 1 100%;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
}
</style>
