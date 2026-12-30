<script setup lang="ts">
/** Die Eckdaten eines Pull Requests: Projekt, wer daran arbeitet, seine Branches und wie groß er ist. */
import { computed } from 'vue'
import type { RemotePull, RemotePullView } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  view: RemotePullView['view']
  project: string
  ci?: RemotePull['ci']
  /** Sein Branch liegt auf dem Rechner in keinem Worktree. */
  noWorktree?: boolean
}>()
const t = useRemoteText()
const messages = usePrMessages()
const size = computed(() => {
  const { commits, files } = props.view
  const words = t.value.pulls
  return [commits && words.commits(commits.count, commits.more), files && words.files(files.total)]
    .filter(Boolean)
    .join(', ')
})
</script>

<template>
  <section class="mt-5">
    <h2 class="m-0 mb-1 text-base font-semibold text-highlighted">{{ t.pulls.details }}</h2>
    <dl
      class="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-lg border border-default bg-elevated p-3 text-sm [&_dd]:m-0 [&_dd]:wrap-anywhere [&_dt]:text-muted"
    >
      <dt>{{ t.project }}</dt>
      <dd>{{ project }}</dd>
      <template v-if="view.assignees.length">
        <dt>{{ messages.pullRequests.assignee }}</dt>
        <dd>{{ view.assignees.join(', ') }}</dd>
      </template>
      <template v-if="view.branch">
        <dt>{{ t.pulls.branch }}</dt>
        <dd>{{ view.branch }}<template v-if="view.base"> → {{ view.base }}</template></dd>
      </template>
      <template v-if="ci">
        <dt>{{ messages.pullRequests.checks }}</dt>
        <dd>{{ t.pulls.ci[ci] }}</dd>
      </template>
      <template v-if="noWorktree">
        <dt>{{ t.pulls.worktree }}</dt>
        <dd>{{ t.pulls.noWorktree }}</dd>
      </template>
      <template v-if="size">
        <dt>{{ messages.pullRequests.changes }}</dt>
        <dd>{{ size }}</dd>
      </template>
    </dl>
  </section>
</template>
