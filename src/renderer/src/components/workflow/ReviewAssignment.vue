<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import type { Assignment, compareAssignment } from '../../../../shared/workflow/assignment'
import type { Ticket } from '../../../../shared/workflow/model'
import { useMessages } from '../../composables/use-i18n'
const props = defineProps<{
  ticket: Ticket
  scope: { original: Assignment | null; current: Assignment | null } | undefined
  differences: ReturnType<typeof compareAssignment>
}>()
const t = useMessages()
const words = computed(() => t.value.workflow.review)
const original = computed(() => props.scope?.original)
const fold = useTemplateRef('fold')
function compare() {
  const element = fold.value
  if (!element) return
  element.open = true
  element.querySelector('summary')?.focus()
}
defineExpose({ compare })
</script>
<template>
  <section class="brief">
    <h2>{{ words.assignment }}</h2>
    <p>{{ ticket.description || ticket.title }}</p>
    <div v-for="(section, i) in ticket.sections" :key="i">
      <strong>{{ section.heading }}</strong>
      <p>{{ section.body }}</p>
    </div>
    <p v-for="reference in ticket.references" :key="reference"><code>{{ reference }}</code></p>
    <p v-if="!scope" role="status">{{ t.environment.worktree.details.reading }}</p>
    <p v-else-if="!original" class="missing">{{ words.unavailable }}</p>
    <details v-else ref="fold" class="original">
      <summary>{{ words.original }} <span v-if="original.commit">· {{ original.commit.slice(0, 8) }}</span></summary>
      <p v-if="!scope.current">{{ words.comparisonMissing }}</p>
      <div v-for="(change, i) of differences" :key="i" class="difference">
        <strong>{{ words.difference[change.kind] }}</strong>
        <span v-if="change.field.startsWith('source/') || change.field.startsWith('section/')">
          · {{ change.field.slice(change.field.indexOf('/') + 1) }}</span
        >
        <del v-if="change.before">{{ change.before }}</del>
        <ins v-if="change.after">{{ change.after }}</ins>
      </div>
      <h3>{{ original.title }}</h3>
      <p>{{ original.description }}</p>
      <ul>
        <li v-for="(label, i) in original.criteria" :key="i">{{ label }}</li>
      </ul>
      <div v-for="(section, i) in original.sections" :key="i">
        <strong>{{ section.heading }}</strong>
        <p>{{ section.body }}</p>
      </div>
      <details v-for="source in original.sources" :key="source.path">
        <summary>{{ source.path }} · {{ source.hash?.slice(0, 8) ?? t.workflow.ticket.missingFile }}</summary>
        <pre v-if="source.text !== null">{{ source.text }}</pre>
        <code v-else>{{ source.hash }}</code>
      </details>
    </details>
  </section>
</template>
<style scoped>
.brief {
  min-width: 0;
  line-height: 1.5;
}
p,
pre {
  white-space: pre-wrap;
  margin: 4px 0 10px;
}
.original {
  margin-block: 10px;
}
.difference {
  padding-block: 8px;
  border-bottom: 1px solid var(--line);
}
del,
ins {
  display: block;
  white-space: pre-wrap;
}
del {
  color: var(--red);
}
ins {
  color: var(--green);
}
.missing {
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
