<script setup lang="ts">
/** Wie alt der Abgleich mit GitHub je Projekt ist und warum kein neuerer da ist; ein Knopf holt ihn sofort. */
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
/** Ohne Repository auf GitHub gibt es nichts abzugleichen. */
const syncs = computed(() => props.projects.some(({ problem }) => problem !== 'unsupported'))
const t = useRemoteText()
const messages = usePrMessages()
</script>

<template>
  <div class="sync">
    <ul class="synced">
      <li v-for="(state, index) in projects" :key="index">
        <b v-if="projects.length > 1">{{ state.name }}</b>
        <span v-if="state.problem">{{ t.pulls.problem[state.problem] }}</span>
        <span v-if="state.syncedMs === undefined && !state.problem">{{ t.pulls.neverSynced }}</span>
        <span v-else-if="state.syncedMs !== undefined"
          >{{ messages.pullRequests.synced }} <AgeWord :ms="state.syncedMs"
        /></span>
      </li>
    </ul>
    <button
      v-if="syncs"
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
