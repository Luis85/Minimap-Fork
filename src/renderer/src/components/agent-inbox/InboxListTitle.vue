<script setup lang="ts">
import { useInboxDraftStore } from '../../stores/inbox-drafts'
import { useInboxViewStore } from '../../stores/inbox-view'
import type { ListRow } from '../../agent-inbox/lists'
import { useMessages } from '../../composables/use-i18n'
defineProps<{ row: ListRow }>()
const memory = useInboxViewStore()
const drafts = useInboxDraftStore()
const t = useMessages()
</script>
<template>
  <span class="title truncate"
    ><span v-if="row.action?.priority" class="priority">{{ t.inbox.questions.priority[row.action.priority] }} · </span>
    <span v-if="memory.preferences.muted?.includes(row.thread.id)" class="draft">{{ t.inbox.questions.muted }} · </span
    ><span v-if="drafts.values.get(row.thread.id)?.body" class="draft">{{ t.inbox.chatWrites.draft }} · </span
    ><span v-for="label in memory.state.labels?.[row.thread.id]" :key="label.name" :data-accent="label.accent"
      >{{ label.name }} · </span
    >{{ row.thread.title }}</span
  >
</template>
<style scoped>
.priority {
  color: var(--amber);
}
.draft,
[data-accent] {
  color: var(--muted);
  font-weight: 400;
}
[data-accent='teal'] {
  color: var(--stage-teal);
}
[data-accent='violet'] {
  color: var(--stage-violet);
}
[data-accent='moss'] {
  color: var(--stage-moss);
}
[data-accent='stone'] {
  color: var(--stage-stone);
}
</style>
