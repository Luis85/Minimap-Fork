<script setup lang="ts">
/** „Abzweigen“ neben „Senden“: Die Nachricht beginnt einen eigenen Chat, auch während der Agent hier arbeitet. */
import { Split } from '@lucide/vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ disabled: boolean }>()
defineEmits<{ branch: [] }>()
const t = useRemoteText()
</script>

<template>
  <button
    type="button"
    class="icon-button branch"
    :aria-label="t.branchOff"
    :title="t.branchOff"
    :disabled="disabled"
    @mousedown.prevent
    @click="$emit('branch')"
  >
    <Split aria-hidden="true" />
  </button>
</template>

<style scoped>
/* Neben „Senden“, auch wenn davor „Unterbrechen“ steht. */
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
