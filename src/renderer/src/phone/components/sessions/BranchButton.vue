<script setup lang="ts">
/** „Abzweigen“ neben „Senden“: Die Nachricht beginnt einen eigenen Chat, auch während der Agent hier arbeitet. */
import { Split } from '@lucide/vue'
import { useReading } from '../../composables/use-reading'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ disabled: boolean }>()
const emit = defineEmits<{ branch: [] }>()
const t = useRemoteText()
const read = useReading()
function branch(): void {
  emit('branch')
  read()
}
</script>

<template>
  <button
    type="button"
    class="icon-button branch"
    :aria-label="t.branchSend"
    :title="t.branchSend"
    :disabled="disabled"
    @mousedown.prevent
    @click="branch"
  >
    <Split aria-hidden="true" />
  </button>
</template>

<style scoped>
/* Vor dem Platz von „Senden“ und „Unterbrechen“. */
.branch {
  flex: none;
  order: 1;
  color: var(--accent);
  background: var(--selected);
  border: 0;
  border-radius: var(--radius-round);
}

.branch:disabled {
  color: var(--composer-label);
  background: transparent;
  opacity: 0.6;
}
</style>
