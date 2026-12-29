<script setup lang="ts">
/** Die Checks des Projekts auf dem Rechner (checks/06), jeder zum Aufklappen mit dem Ende seiner Ausgabe. */
import { computed } from 'vue'
import type { ProjectCheckView } from '../../../../shared/pull-request-view'
import CheckParts from '../../components/pull-requests/CheckParts.vue'
import { usePrMessages } from '../../composables/use-pr-messages'
import { durationWord } from '../../costs/format'
import { checkDetail } from '../../pull-requests/project-checks'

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
const facts = ({ because, commit, ms }: ProjectCheckView): string =>
  [
    commit && (because === 'commit' ? words.value.older(commit) : words.value.commit(commit)),
    ms !== undefined && durationWord(ms)
  ]
    .filter(Boolean)
    .join(' · ')
</script>

<template>
  <section>
    <h2>{{ words.title }}</h2>
    <p role="status">{{ summary }}</p>
    <details v-for="(check, index) in checks" :key="index">
      <summary>
        <span class="name"
          >{{ check.title || words.unreadable
          }}<small v-if="check.required">{{ ` · ${messages.prChecks.required}` }}</small>
          <small v-if="facts(check)" class="facts">{{ facts(check) }}</small></span
        >
        <span :class="{ bad: check.state === 'failed' || check.state === 'broken' }">{{
          words.states[check.state]
        }}</span>
      </summary>
      <p v-if="checkDetail(check, words)">{{ checkDetail(check, words) }}</p>
      <CheckParts v-if="check.parts" :parts="check.parts" :title="check.title" />
    </details>
  </section>
</template>

<style scoped>
section {
  margin-bottom: 18px;
}

h2 {
  font-size: var(--text-l);
}

summary {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding: 11px 0;
  min-height: 44px;
}

.name {
  min-width: 0;
  overflow-wrap: anywhere;
}

small {
  color: var(--muted);
}

.facts {
  display: block;
}
</style>
