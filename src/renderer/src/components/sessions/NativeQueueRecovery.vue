<script setup lang="ts">
/** Zeigt den abweichenden Wortlaut eines älteren Entwurfs bis zur ausdrücklichen Entscheidung. */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { decideRecovery } from '../../sessions/native-draft'
import type { Draft } from '../../sessions/native-queue'

defineProps<{ queue: Draft['queue']; locked: boolean }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeChat.queue)
</script>
<template>
  <div v-if="queue.recovery?.length" class="recoveries">
    <div v-for="row in queue.recovery" :key="row.id" class="queue queue-recovery">
      <span role="status">{{ t.different }}</span>
      <p class="wording" tabindex="0">{{ row.text }}</p>
      <div class="controls">
        <button type="button" class="button small keep" :disabled="locked" @click="decideRecovery(queue, row, true)">
          {{ t.apply }}
        </button>
        <button
          type="button"
          class="button quiet small discard"
          :disabled="locked"
          @click="decideRecovery(queue, row, false)"
        >
          {{ t.discard }}
        </button>
      </div>
    </div>
  </div>
</template>
<style scoped>
.recoveries {
  max-height: 14em;
  overflow: auto;
}
.wording {
  margin: 4px 0;
  white-space: pre-wrap;
  max-height: 7em;
  overflow: auto;
  user-select: text;
}
.queue-recovery {
  font-size: var(--text-m);
  overflow-wrap: anywhere;
  color: var(--muted);
  border-bottom: 1px solid var(--composer-edge);
  padding: 0 2px 8px;
  margin-bottom: 8px;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
}
</style>
