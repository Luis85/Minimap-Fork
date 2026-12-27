<script setup lang="ts">
/** „PR erstellen“ neben „Senden“ (remote-control/212), mit der Zahl der geänderten Dateien (277). Gesperrt nennt ein Tipp den Grund. */
import { GitPullRequestCreate } from '@lucide/vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ blocked: boolean; count: number }>()
defineEmits<{ pull: [] }>()
const t = useRemoteText()
</script>

<template>
  <button
    type="button"
    class="pull"
    :aria-label="`${t.work.create}, ${t.work.files(count)}`"
    :title="t.work.create"
    :aria-disabled="blocked"
    @click="$emit('pull')"
  >
    <GitPullRequestCreate aria-hidden="true" />
    <span class="count" aria-hidden="true">{{ count > 99 ? '99+' : count }}</span>
  </button>
</template>

<style scoped>
.pull {
  position: relative;
  flex: none;
  width: 44px;
  color: var(--accent);
}

/* Über dem Zeichen und nie breiter als der Knopf: Zeichen und „Senden“ daneben bleiben frei. */
.count {
  position: absolute;
  top: -4px;
  right: 0;
  box-sizing: border-box;
  min-width: 16px;
  padding: 0 4px;
  color: var(--base);
  font-size: var(--text-s);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 16px;
  text-align: center;
  background: var(--accent);
  border-radius: 8px;
}

.pull[aria-disabled='true'] {
  opacity: 0.6;
}
</style>
