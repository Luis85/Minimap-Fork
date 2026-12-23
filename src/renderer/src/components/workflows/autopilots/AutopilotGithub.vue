<script setup lang="ts">
import { computed, ref } from 'vue'
import { useNow } from '../../../composables/use-now'
import { useWorkflowAutopilotsStore } from '../../../stores/workflow-autopilots'
import { githubLine } from '../../../workflows/autopilots/lines'
import { texts } from '../../../workflows/autopilots/texts'
import AppIcon from '../../ui/AppIcon.vue'

// Wann Minimap GitHub zuletzt las, oder warum es scheiterte; nur, solange ein Autopilot auf Pull Requests hört.
const store = useWorkflowAutopilotsStore()
const now = useNow()
const reading = ref(false)
const l = computed(() => texts().github)
async function refresh() {
  reading.value = true
  await store.readNow()
  reading.value = false
}
</script>
<template>
  <template v-if="store.github">
    <span class="github" role="status">{{ githubLine(store.github, now) }}</span>
    <button
      type="button"
      class="button quiet"
      :aria-label="l.refresh"
      :title="l.refresh"
      :disabled="reading"
      @click="refresh"
    >
      <AppIcon name="reload" />
    </button>
  </template>
</template>
<style scoped>
.github {
  color: var(--muted);
  font-size: var(--text-m);
}
</style>
