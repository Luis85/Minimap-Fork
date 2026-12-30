<script setup lang="ts">
/** Die Checks des Projekts auf dem Rechner (checks/06), und wie viele der Pflicht-Checks bestanden sind. */
import { computed } from 'vue'
import type { ProjectCheckView } from '../../../../../shared/pull-request-view'
import { usePrMessages } from '../../../composables/use-pr-messages'
import PullProjectCheck from './PullProjectCheck.vue'

const props = defineProps<{ checks: ProjectCheckView[] }>()
const messages = usePrMessages()
const words = computed(() => messages.value.prChecks.local)
const required = computed(() => props.checks.filter((check) => check.required))
const done = computed(() => required.value.filter(({ state }) => state === 'passed').length)
const summary = computed(() => {
  if (!required.value.length) return words.value.optionalOnly
  return done.value < required.value.length
    ? words.value.progress(done.value, required.value.length)
    : words.value.allPassed
})
</script>

<template>
  <section v-if="checks.length" class="mb-4.5">
    <h2 class="text-lg">{{ words.title }}</h2>
    <p role="status">{{ summary }}</p>
    <PullProjectCheck v-for="(check, index) in checks" :key="index" :check="check" />
  </section>
</template>
