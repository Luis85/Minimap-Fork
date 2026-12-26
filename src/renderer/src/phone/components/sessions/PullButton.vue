<script setup lang="ts">
/** „PR erstellen“ neben „Senden“ (remote-control/212). Gesperrt nennt ein Tipp den Grund; gibt es den Pull Request schon, führt er hin. */
import { computed } from 'vue'
import { GitPullRequest, GitPullRequestCreate } from '@lucide/vue'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{ exists: boolean; number: number | undefined; blocked: boolean }>()
defineEmits<{ pull: [] }>()
const t = useRemoteText()
const label = computed(() => {
  if (!props.exists) return t.value.work.create
  return props.number === undefined ? t.value.pulls.one : t.value.work.open(props.number)
})
</script>

<template>
  <button
    type="button"
    class="icon-button pull"
    :aria-label="label"
    :title="label"
    :aria-disabled="blocked && !exists"
    @mousedown.prevent
    @click="$emit('pull')"
  >
    <GitPullRequestCreate v-if="!exists" aria-hidden="true" />
    <GitPullRequest v-else aria-hidden="true" />
  </button>
</template>

<style scoped>
/* Vor dem Platz von „Senden“ und „Unterbrechen“. */
.pull {
  flex: none;
  order: 1;
  color: var(--accent);
  background: var(--selected);
  border: 0;
  border-radius: var(--radius-round);
}

.pull[aria-disabled='true'] {
  color: var(--composer-label);
  background: transparent;
  opacity: 0.6;
}
</style>
