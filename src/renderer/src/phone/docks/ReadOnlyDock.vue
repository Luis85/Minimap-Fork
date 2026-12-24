<script setup lang="ts">
/** Statt eines gesperrten Feldes: dass man hier nur liest, und warum. */
import { computed } from 'vue'
import { Lock } from '@lucide/vue'
import { useRemoteText } from '../composables/use-remote-text'
import type { ReadOnlyReason } from '../session-dock'

const props = defineProps<{ reason: ReadOnlyReason }>()
defineEmits<{ device: [] }>()
const t = useRemoteText()
const why = computed(
  () => ({ right: t.value.noRight, place: t.value.checkThere, closed: t.value.closedProject })[props.reason]
)
</script>

<template>
  <footer class="dock">
    <div class="reason">
      <Lock :size="16" aria-hidden="true" />
      <span><b>{{ t.readOnly }}</b>{{ why }}</span>
    </div>
    <button v-if="reason === 'right'" type="button" class="button" @click="$emit('device')">{{ t.toDevice }}</button>
  </footer>
</template>

<style scoped>
.reason {
  display: flex;
  flex: 1 1 150px;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  color: var(--muted);
  font-size: var(--text-m);
  line-height: 1.35;
}

b {
  display: block;
  color: var(--text);
}
</style>
