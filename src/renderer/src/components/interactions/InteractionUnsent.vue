<script setup lang="ts">
/**
 * Der angefangene eigene Text einer Frage, die inzwischen beantwortet, abgelehnt oder geschlossen ist, etwa am Handy
 * (remote-control/431): Er bleibt lesbar und kopierbar, bis der Nutzer ihn schließt.
 */
import { computed, onUnmounted, ref } from 'vue'
import type { FrameItem } from '../../../../shared/interactions/frame'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useInteractionsStore } from '../../stores/interactions'

const props = defineProps<{ item: FrameItem }>()

const t = useMessages()
const words = computed(() => t.value.interactions)
const store = useInteractionsStore()
const text = computed(() =>
  props.item.state === 'pending' ? undefined : store.ownDrafts[props.item.interactionId]?.trim() || undefined
)
const label = computed(() => (props.item.state === 'answered' ? words.value.unsent.answered : words.value.notSent))
const copied = ref<'copied' | 'copyFailed'>()
let reset: ReturnType<typeof setTimeout> | undefined
onUnmounted(() => clearTimeout(reset))

async function copy(): Promise<void> {
  if (text.value === undefined) return
  const written = await api.clipboard.writeText(text.value).catch(() => ({ ok: false }))
  copied.value = written.ok ? 'copied' : 'copyFailed'
  clearTimeout(reset)
  reset = setTimeout(() => (copied.value = undefined), 1600)
}
</script>

<template>
  <div v-if="text" class="unsent" data-test="unsent">
    <span class="label">{{ label }}</span>
    <p class="text" dir="auto">{{ text }}</p>
    <div class="unsent-actions">
      <button type="button" class="button small" @click="copy">
        <span aria-live="polite">{{ words.unsent[copied ?? 'copy'] }}</span>
      </button>
      <button type="button" class="button quiet small" @click="store.draftOwn(item.interactionId, undefined)">
        {{ words.unsent.close }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.unsent {
  display: grid;
  gap: 6px;
  width: 100%;
  min-width: 0;
}

.label {
  color: var(--muted);
  font-size: var(--text-s);
}

.text {
  max-height: 160px;
  margin: 0;
  overflow: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
}

.unsent-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
</style>
