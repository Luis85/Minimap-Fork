<script setup lang="ts">
/**
 * Was der Antwort auf eine Frage im Weg steht (remote-control/431, 432): Der Agent änderte die Frage, während der Nutzer
 * schrieb, oder die gesicherte Antwort ist noch nicht bei ihm. Steht im Rahmen und an der Karte im Chat.
 */
import { computed } from 'vue'
import type { FrameItem } from '../../../../shared/interactions/frame'
import { useMessages } from '../../composables/use-i18n'
import { useInteractionsStore } from '../../stores/interactions'

const props = defineProps<{ item: FrameItem }>()

const t = useMessages()
const words = computed(() => t.value.interactions)
const store = useInteractionsStore()
const isOutdated = computed(() => props.item.state === 'pending' && store.isOwnOutdated(props.item))

/** Der Text gilt damit der gezeigten Fassung. */
function keep(): void {
  store.draftOwn(props.item.interactionId, store.ownDrafts[props.item.interactionId])
}
</script>

<template>
  <div v-if="isOutdated" class="changed" data-test="own-outdated">
    <span role="alert">{{ words.unsent.changed }}</span>
    <button type="button" class="button small" @click="keep">{{ words.unsent.keep }}</button>
  </div>
  <p v-else-if="item.deliveryHold" class="hold" role="status">{{ words.deliveryHold[item.deliveryHold] }}</p>
</template>

<style scoped>
.changed {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  color: var(--amber);
}

.hold {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
