<script setup lang="ts">
/** Wie alt der Abgleich je Projekt ist und was daran scheiterte; ein Knopf holt ihn sofort, erst aus Git, dann von GitHub. */
import { RefreshCw } from '@lucide/vue'
import { computed } from 'vue'
import type { RemotePullList } from '../../../../shared/remote/pulls'
import { usePrMessages } from '../../composables/use-pr-messages'
import { useRemoteText } from '../composables/use-remote-text'
import { useConnection } from '../composables/use-connection'
import AgeWord from './AgeWord.vue'

const props = defineProps<{ projects: RemotePullList['projects']; syncing: boolean }>()
defineEmits<{ sync: [] }>()
const { online } = useConnection()
/** Git ist die Grundlage: Sein Alter zählt, das von GitHub nur, solange noch nichts geholt ist. Kein GitHub ist kein Fehler. */
const states = computed(() =>
  props.projects.map(({ name, problem, fetchFailed, fetchedMs, syncedMs }) => ({
    name,
    problem: problem === 'unsupported' ? undefined : problem,
    fetchFailed,
    age: fetchedMs ?? (fetchFailed ? undefined : syncedMs),
    local: problem === 'unsupported' && !fetchFailed && fetchedMs === undefined
  }))
)
const t = useRemoteText()
const messages = usePrMessages()
</script>

<template>
  <div class="sync">
    <ul class="synced">
      <li v-for="(state, index) in states" :key="index">
        <b v-if="projects.length > 1">{{ state.name }}</b>
        <span v-if="state.fetchFailed">{{ t.pulls.fetchFailed }}</span>
        <span v-if="state.problem">{{ t.pulls.problem[state.problem] }}</span>
        <span v-if="state.age !== undefined">{{ messages.pullRequests.synced }} <AgeWord :ms="state.age" /></span>
        <span v-else-if="state.local">{{ t.pulls.noServer }}</span>
        <span v-else-if="!state.problem && !state.fetchFailed">{{ t.pulls.neverSynced }}</span>
      </li>
    </ul>
    <button
      type="button"
      class="button quiet"
      :aria-label="messages.pullRequests.sync"
      :aria-busy="syncing"
      :disabled="syncing || !online"
      @click="$emit('sync')"
    >
      <RefreshCw :size="18" :class="{ turning: syncing }" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.sync {
  display: flex;
  gap: 8px;
  align-items: center;
}

.sync .button {
  flex: none;
  min-width: 44px;
  margin-left: auto;
}

@media (prefers-reduced-motion: no-preference) {
  .turning {
    animation: turn 1s linear infinite;
  }
}

@keyframes turn {
  to {
    transform: rotate(360deg);
  }
}

.synced {
  margin: 8px 0 4px;
  padding: 0;
  color: var(--muted);
  font-size: var(--text-m);
  list-style: none;
}

.synced li {
  display: flex;
  flex-wrap: wrap;
  gap: 0 8px;
}
</style>
