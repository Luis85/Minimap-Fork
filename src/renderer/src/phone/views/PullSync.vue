<script setup lang="ts">
/** Wie alt der Abgleich ist, bei mehreren Projekten der älteste; ein Knopf holt ihn sofort, erst aus Git, dann von der Plattform. */
import { RefreshCw } from '@lucide/vue'
import { computed } from 'vue'
import type { RemotePullList } from '../../../../shared/remote/pulls'
import { usePrMessages } from '../../composables/use-pr-messages'
import { useConnection } from '../composables/use-connection'
import { syncAge } from '../pull-list'
import AgeWord from './AgeWord.vue'

const props = defineProps<{ projects: RemotePullList['projects']; syncing: boolean }>()
defineEmits<{ sync: [] }>()
const { online } = useConnection()
const messages = usePrMessages()
const age = computed(() => {
  const ages = props.projects.map(syncAge).filter((ms) => ms !== undefined)
  return ages.length ? Math.max(...ages) : undefined
})
</script>

<template>
  <div class="sync">
    <span v-if="age !== undefined" class="quiet"
      ><span class="synced">{{ messages.pullRequests.synced }}</span>{{ ' ' }}<AgeWord :ms="age"
    /></span>
    <button
      type="button"
      class="button quiet"
      :aria-label="messages.pullRequests.sync(undefined)"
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
  flex: none;
  gap: 4px;
  align-items: center;
  margin-right: -8px;
  margin-left: auto;
}

.sync .button {
  flex: none;
  min-width: 44px;
}

/* Schmal bleibt der Platz dem Projekt; vorgelesen wird es weiter. */
@media (max-width: 380px) {
  .synced {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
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
</style>
