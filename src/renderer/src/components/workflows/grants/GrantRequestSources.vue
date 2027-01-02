<script setup lang="ts">
/** Die Dateien hinter einer Bitte: gegenüber der letzten Freigabe nur, was anders ist; sonst ihr ganzer Inhalt. */
import { computed } from 'vue'
import { currentLanguage, useMessages } from '../../../composables/use-i18n'
import { dayOf, sourceDiff } from '../../../workflows/grant-request-view'
import type { GrantRequest } from '../../../../../shared/workflows/grant-requests'
import DiffBody from '../../ui/DiffBody.vue'

const props = defineProps<{ request: GrantRequest }>()
const t = useMessages()
const l = computed(() => t.value.workflows.grants)
const files = computed(() => props.request.sources.map((source) => ({ source, view: sourceDiff(source) })))
const title = computed(() => {
  const { approvedAt } = props.request
  return approvedAt === undefined ? l.value.contents : l.value.changedSince(dayOf(approvedAt, currentLanguage()))
})
</script>
<template>
  <section v-if="files.length || request.approvedAt !== undefined">
    <h2>{{ title }}</h2>
    <p v-if="!files.length">{{ l.unchanged }}</p>
    <div v-for="{ source, view } in files" :key="source.path" class="file" :data-source="source.path">
      <code>{{ source.path }}</code>
      <DiffBody
        :label="source.path"
        :view="view"
        :truncated="!!source.cut"
        :failure="source.withheld && l.withheld"
        :words="{ binary: '', empty: l.unchanged, truncated: l.cut }"
        wrap
        fold
      />
    </div>
    <p v-if="files.length" class="limit">{{ l.notShown }}</p>
  </section>
</template>
<style scoped>
h2 {
  margin: 0 0 6px;
  font-size: var(--text-m);
}
p {
  margin: 0;
}
.file {
  margin-bottom: 10px;
}
.file .diff {
  max-height: min(320px, 40vh);
}
code {
  font: var(--text-s) var(--mono);
  overflow-wrap: anywhere;
}
.limit {
  color: var(--muted);
}
</style>
