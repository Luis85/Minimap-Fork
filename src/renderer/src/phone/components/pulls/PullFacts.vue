<script setup lang="ts">
/** Die Details-Box eines Pull Requests, ganz oben (532): was ansteht, die Eckdaten und wie alt der Stand der Plattform ist. */
import { computed } from 'vue'
import type { RemotePull, RemotePullView } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  /** Aus der Liste: steht da, bevor die Einzelheiten geladen sind. */
  pull: RemotePull
  view: RemotePullView['view'] | undefined
  /** Sein Branch liegt auf dem Rechner in keinem Worktree. */
  noWorktree: boolean
}>()
/** `notes`: was ansteht. `state`: Alter und Grund. */
defineSlots<{ notes?(): unknown; state?(): unknown }>()
const t = useRemoteText()
const messages = usePrMessages()
const facts = computed(() => {
  const { pull, view, noWorktree } = props
  const { pulls: words, project } = t.value
  const { pullRequests } = messages.value
  const branch = view?.branch ?? pull.branch
  const base = view?.base ?? pull.base
  const size = [
    view?.commits && words.commits(view.commits.count, view.commits.more),
    view?.files && words.files(view.files.total)
  ]
  const all: [name: string, text: string | false | undefined][] = [
    [project, pull.project],
    [words.blocked, pull.blocked && (pull.blockers.join(', ') || words.unnamed)],
    [pullRequests.assignee, view?.assignees.join(', ')],
    [words.branch, branch && [branch, base].filter(Boolean).join(' → ')],
    [pullRequests.checks, pull.ci && words.ci[pull.ci]],
    [words.worktree, noWorktree && words.noWorktree],
    [pullRequests.changes, size.filter(Boolean).join(', ')]
  ]
  return all.flatMap(([name, text]) => (text ? [{ name, text }] : []))
})
</script>

<template>
  <section data-slot="details" class="rounded-lg border border-solid border-default bg-elevated p-3">
    <h2 class="sr-only">{{ t.pulls.details }}</h2>
    <slot name="notes" />
    <dl
      class="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm [&_dd]:m-0 [&_dd]:wrap-anywhere [&_dt]:text-muted"
    >
      <template v-for="{ name, text } in facts" :key="name">
        <dt>{{ name }}</dt>
        <dd>{{ text }}</dd>
      </template>
    </dl>
    <slot name="state" />
  </section>
</template>
