<script setup lang="ts">
import { computed } from 'vue'
import { usePluginStates } from '../../composables/use-plugin-states'
import { usePrMessages } from '../../composables/use-pr-messages'
import { currentLocale } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { active, nameOf } from '../../pull-requests/list'
import type { PullRequest } from '../../../../shared/pull-requests'
import { openRequests } from '../../pull-requests/page'

const props = defineProps<{ revision: string; branch: string | null }>()
const { running } = usePluginStates()
const store = usePullRequestsStore()
const actions = useSidebarActions()
const messages = usePrMessages()
const words = computed(() => messages.value.pullRequests)
const enabled = computed(() => running.value.has('pull-requests'))
const branch = computed(() => {
  if (props.revision === 'HEAD') return props.branch
  if (props.revision.startsWith('refs/heads/')) return props.revision.slice(11)
  if (props.revision.startsWith('refs/remotes/origin/')) return props.revision.slice(20)
  return null
})
const matching = computed(() => store.items.filter((pr) => active(pr) && (!branch.value || pr.branch === branch.value)))
const busy = computed(() => store.saving || store.loading)
const syncDisabled = computed(() => busy.value || !store.snapshot)
const noResults = computed(() => store.snapshot && !matching.value.length)
function state(pr: PullRequest) {
  if (!pr.github) return words.value.unpublished
  return pr.github.draft ? words.value.draft : words.value.open
}
function toggle(event: Event) {
  if (event.target instanceof HTMLDetailsElement && event.target.open && !store.snapshot && !busy.value)
    void store.load()
}
async function open(id?: string) {
  if (!enabled.value || !(await openRequests(actions))) return
  if (id) store.open(id)
  else store.showList('')
}
</script>
<template>
  <details v-if="enabled" class="requests" @toggle="toggle">
    <summary>{{ words.title }} <small v-if="branch">{{ branch }}</small></summary>
    <div class="commands">
      <button class="button small" @click="open()">{{ words.allPullRequests }}</button>
      <button class="button small" :disabled="syncDisabled" @click="store.change({ kind: 'sync' })">
        {{ words.sync }}
      </button>
    </div>
    <small v-if="store.snapshot?.syncedAt"
      >{{ words.synced }} · {{ new Date(store.snapshot.syncedAt).toLocaleString(currentLocale()) }}</small
    >
    <p role="alert" v-if="store.problem">
      {{ words.errors[store.problem] }} <button class="button small" @click="store.load">{{ words.refresh }}</button>
    </p>
    <p v-else-if="busy" role="status">{{ words.loading }}</p>
    <p v-else-if="noResults">{{ words.noResults }}</p>
    <button v-for="pr in matching" :key="pr.id" class="row" @click="open(pr.id)">
      {{ nameOf(pr) }}
      <small>{{ pr.branch }} → {{ pr.base }} · {{ state(pr) }}</small>
    </button>
  </details>
</template>
<style scoped>
.commands {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 4px 12px;
}
.requests > small {
  padding: 4px 12px;
}
</style>
