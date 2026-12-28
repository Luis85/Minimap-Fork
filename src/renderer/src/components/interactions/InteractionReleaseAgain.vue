<script setup lang="ts">
/**
 * „Noch einmal freigeben“ an einer schon beantworteten Frage (workflow-board/94, E322): nur, solange ein Workflow-Lauf auf
 * eine neue Antwort wartet. Darüber steht die bisherige Antwort in der Vorschau des Rahmens, hier, was der Klick bewirkt.
 */
import type { FrameItem } from '../../../../shared/interactions/frame'
import { useMessages } from '../../composables/use-i18n'
import { useInteractionsStore } from '../../stores/interactions'

const props = defineProps<{ item: FrameItem; disabled?: boolean }>()
const emit = defineEmits<{ settled: [] }>()

const t = useMessages()
const store = useInteractionsStore()

async function release(): Promise<void> {
  await store.releaseAgain(props.item)
  emit('settled')
}
</script>

<template>
  <div v-if="item.releaseAgain" class="again" data-test="release-again">
    <p class="again-word" role="status">{{ t.interactions.again.waits }}</p>
    <button type="button" class="button" :disabled="disabled" @click="release">
      {{ t.interactions.again.release }}
    </button>
  </div>
</template>

<style scoped>
.again {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
}

.again-word {
  margin: 0;
}
</style>
