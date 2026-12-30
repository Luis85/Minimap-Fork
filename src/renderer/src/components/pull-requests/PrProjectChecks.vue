<script setup lang="ts">
/** Die Checks des Projekts auf diesem Rechner beim Pull Request (checks/06), mit Ausgabe und Weg zum Lauf. */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { api } from '../../app/api'
import { usePrMessages } from '../../composables/use-pr-messages'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { openRequired, touchedBy, type ProjectCheck } from '../../../../shared/pr-checks'
import type { PrInspection } from '../../../../shared/pull-requests'
import PrProjectCheck from './PrProjectCheck.vue'

const props = defineProps<{ inspection: PrInspection }>()
const store = usePullRequestsStore()
const messages = usePrMessages()
const words = computed(() => messages.value.prChecks.local)
const checks = computed<ProjectCheck[]>(() => props.inspection.projectChecks ?? [])
/** Was diese Änderung betrifft, steht oben. */
const rows = computed(() =>
  checks.value
    .map((check) => ({ check, touches: touchedBy(check, props.inspection.files) }))
    .toSorted((a, b) => Number(b.touches) - Number(a.touches))
)
const required = computed(() => checks.value.filter((check) => check.required).length)
const open = computed(() => openRequired(checks.value).length)
const summary = computed(() => {
  if (!required.value) return words.value.optionalOnly
  return open.value ? words.value.progress(required.value - open.value, required.value) : words.value.allPassed
})

const expanded = ref<string>()
watch(
  () => store.id,
  () => (expanded.value = undefined)
)

/** Ein Lauf meldet jeden Schritt; gelesen wird erst, wenn er kurz still ist. */
const QUIET_MS = 600
let timer: ReturnType<typeof setTimeout> | undefined
const unlisten = api.workflowRuns.onChanged(({ part }) => {
  if (part !== 'runs') return
  clearTimeout(timer)
  timer = setTimeout(() => void store.refreshProjectChecks(), QUIET_MS)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  unlisten()
})
</script>
<template>
  <section class="project-checks">
    <h3>{{ words.title }}</h3>
    <p role="status" :class="{ attention: open }">{{ summary }}</p>
    <ul>
      <PrProjectCheck
        v-for="{ check, touches } in rows"
        :key="check.name"
        :check="check"
        :touches="touches"
        :head="inspection.head"
        :expanded="expanded === check.name"
        @toggle="expanded = expanded === check.name ? undefined : check.name"
      />
    </ul>
  </section>
</template>
<style scoped>
ul {
  list-style: none;
  padding: 0;
}
.attention {
  color: var(--amber);
}
</style>
