<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { usePullRequestsStore } from '../../stores/pull-requests'
import type { PullRequest } from '../../../../shared/pull-requests'
import PrSchedule from '../pull-requests/PrSchedule.vue'
const props = defineProps<{ pr: PullRequest }>()
const store = usePullRequestsStore()
const actions = useSidebarActions()
const t = useMessages()
const current = computed(() => store.items.find((p) => p.id === props.pr.id) ?? props.pr)
async function open() {
  if (await actions.openPage('pullRequests')) store.open(current.value.id)
}
</script>
<template>
  <section>
    <div class="row">
      <button class="button quiet" @click="open">
        {{ t.workflow.features.workPackage.showPr }} · {{ current.title }}
      </button>
      <small
        >{{ current.github ? '#' + current.github.number : t.pullRequests.unpublished }} · {{ current.branch }} →
        {{ current.base }}</small
      >
    </div>
    <PrSchedule :pr="current" />
  </section>
</template>
<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
small {
  color: var(--muted);
  font-size: var(--text-s);
}
button.button {
  white-space: normal;
  overflow-wrap: anywhere;
}
</style>
