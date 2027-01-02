<script setup lang="ts">
import { computed, ref } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { usePrDraftsStore } from '../../stores/pr-drafts'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { useMessages } from '../../composables/use-i18n'
import PrSessions from './PrSessions.vue'
const props = defineProps<{ pr: PullRequest }>()
const messages = useMessages()
const words = computed(() => messages.value.workContexts.prDraft)
const drafts = usePrDraftsStore()
const store = usePullRequestsStore()
const related = computed(() =>
  store.items.filter(
    (p) => p.id !== props.pr.id && p.contextId === props.pr.contextId && p.worktree && !p.closed && !p.merged
  )
)
const target = ref('')
const summary = ref('')
function transfer() {
  const destination = related.value.find((p) => p.id === target.value)
  if (!destination || !summary.value.trim()) return
  const draft = drafts.get('pr:' + destination.id)
  if (draft.busy || draft.submitted) return
  draft.prompt = [draft.prompt, props.pr.title + ' → ' + destination.title, summary.value.trim()]
    .filter(Boolean)
    .join('\n\n')
  store.open(destination.id)
}
</script>
<template>
  <section>
    <h3>{{ words.history }}</h3>
    <PrSessions :pr="pr">
      <template #none><p>{{ words.noSessions }}</p></template>
    </PrSessions>
    <details v-if="pr.contextId && related.length">
      <summary>{{ words.transfer }}</summary>
      <label
        >{{ words.target }}
        <select v-model="target">
          <option disabled value="">{{ words.target }}</option>
          <option v-for="p in related" :key="p.id" :value="p.id">{{ p.title }}</option>
        </select></label
      >
      <textarea v-model="summary" :aria-label="words.summary" :placeholder="words.summary" rows="3" />
      <button class="button" type="button" :disabled="!target || !summary.trim()" @click="transfer">
        {{ words.prepare }}
      </button>
    </details>
  </section>
</template>
<style scoped>
summary {
  cursor: pointer;
}
textarea {
  width: 100%;
  margin: 8px 0;
}
</style>
