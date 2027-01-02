<script setup lang="ts">
/** Die Details-Box eines Pull Requests, zuoberst im Überblick (remote-control/532): was ansteht, dann die Eckdaten. */
import { computed } from 'vue'
import { handoverOf } from '../../../../shared/pull-request-handover'
import type { PullRequest } from '../../../../shared/pull-requests'
import { usePrMessages } from '../../composables/use-pr-messages'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { active, dependencies } from '../../pull-requests/list'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { useWorkContextsStore } from '../../stores/work-contexts'

const props = defineProps<{ pr: PullRequest }>()
const store = usePullRequestsStore()
const contexts = useWorkContextsStore()
const actions = useSidebarActions()
const t = usePrMessages()
const m = computed(() => t.value.pullRequests)
const context = computed(() => contexts.contexts.find(({ id }) => id === props.pr.contextId))
const asks = computed(() => handoverOf(props.pr) === 'question')
const failed = computed(() => active(props.pr) && props.pr.platform?.signals?.ci === 'failed')
const looped = computed(() => dependencies(store.items, props.pr).ambiguous)
</script>
<template>
  <section class="pr-panel" :aria-label="m.progress.details">
    <button v-if="asks" type="button" class="pr-entry pr-warning" @click="store.tab = 'development'">
      {{ m.progress.asks }}
    </button>
    <button v-if="failed" type="button" class="pr-entry failed" @click="store.tab = 'review'">
      {{ m.progress.failed }}
    </button>
    <p v-if="pr.blockers.length" class="pr-warning">{{ m.blocked }} · {{ pr.blockers.join(', ') }}</p>
    <p v-if="looped" class="pr-warning">{{ m.cycle }}</p>
    <div class="pr-row">
      <code>{{ pr.branch ?? m.unknown }} → {{ pr.base ?? m.unknown }}</code>
      <span>{{ pr.assignees.join(', ') || m.unassigned }}</span>
      <span v-if="pr.platform">{{ m.platforms[pr.platform.kind] }} · {{ pr.platform.repository }}</span>
      <span v-else>{{ m.unpublished }}</span>
      <button v-if="context" type="button" class="button quiet" @click="actions.openWorkContext(context.id)">
        {{ context.title }}
      </button>
    </div>
  </section>
</template>
<style scoped>
.pr-row {
  font-size: var(--text-s);
}
.pr-entry {
  width: 100%;
}
.failed {
  color: var(--red);
}
</style>
