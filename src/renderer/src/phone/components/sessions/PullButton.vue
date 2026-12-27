<script setup lang="ts">
/** „PR erstellen“ neben „Senden“ (remote-control/212). Gesperrt nennt ein Tipp den Grund. */
import { GitPullRequestCreate } from '@lucide/vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{ blocked: boolean }>()
defineEmits<{ pull: [] }>()
const t = useRemoteText()
</script>

<template>
  <button
    type="button"
    class="pull"
    :aria-label="t.work.create"
    :title="t.work.create"
    :aria-disabled="blocked"
    @click="$emit('pull')"
  >
    <GitPullRequestCreate aria-hidden="true" />
  </button>
</template>

<style scoped>
.pull {
  flex: none;
  width: 44px;
  color: var(--accent);
}

.pull[aria-disabled='true'] {
  opacity: 0.6;
}
</style>
