<script setup lang="ts">
/** Der Bericht zum Lesen: Kurzfassung, Übersichten, Befunde und Prüfungen, in dieser Reihenfolge. */
import { computed } from 'vue'
import type { ReportFrame } from '../../../../../shared/interactions/quick/report'
import { useMessages } from '../../../composables/use-i18n'
import PageFinding from './PageFinding.vue'
import PageTable from './PageTable.vue'
import PageText from './PageText.vue'

const props = defineProps<{ report: ReportFrame }>()
const messages = useMessages()
const words = computed(() => messages.value.interactions.report)
const checks = computed(() =>
  (props.report.checks ?? []).map(({ id, requirement, test, result }) => ({
    id,
    requirement,
    test,
    state: words.value.checkState[result ?? (test === undefined ? 'untested' : 'not_run')]
  }))
)
</script>

<template>
  <article>
    <p v-if="report.summary" class="summary"><PageText :text="report.summary" /></p>
    <PageTable v-for="table in report.tables ?? []" :key="table.id" :table="table" />
    <section v-if="report.findings.length">
      <h2>{{ words.findings }}</h2>
      <ul>
        <PageFinding v-for="finding in report.findings" :key="finding.id" :finding="finding" />
      </ul>
    </section>
    <section v-if="checks.length">
      <h2>{{ words.checks }}</h2>
      <ul>
        <li v-for="check in checks" :key="check.id" class="check">
          <PageText :text="check.requirement" />
          <p class="text-sm text-muted">
            {{ check.state }}<template v-if="check.test"> · <PageText :text="check.test" /></template>
          </p>
        </li>
      </ul>
    </section>
    <p v-if="report.ticket" class="text-sm text-muted">{{ words.ticket }}: <PageText :text="report.ticket" /></p>
  </article>
</template>

<style scoped>
.summary {
  margin: 0;
  font-size: var(--text-reader);
  line-height: 1.6;
}

section {
  margin-top: 20px;
}

section > :deep(h2),
h2 {
  margin: 0 0 8px;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.check {
  padding: 12px 0;
  border-top: 1px solid var(--line);
}

.check p {
  margin: 4px 0 0;
}
</style>
