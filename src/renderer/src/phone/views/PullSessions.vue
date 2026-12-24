<script setup lang="ts">
/** Die laufenden Sessions eines Pull Requests; ein Tipp öffnet sie. */
import type { RemoteRow } from '../../../../shared/remote'
import { sessionStatusWord, statusClass } from '../../sessions/status'
import { useRemoteText } from '../composables/use-remote-text'
import AgeWord from './AgeWord.vue'

defineProps<{ sessions: RemoteRow[] }>()
defineEmits<{ open: [row: RemoteRow] }>()
const t = useRemoteText()
</script>

<template>
  <section>
    <h2>{{ t.pulls.sessions }}</h2>
    <ul class="rows">
      <li v-for="row in sessions" :key="row.id">
        <button type="button" class="row-button" @click="$emit('open', row)">
          <span class="row-title">{{ row.title }}</span>
          <span class="row-meta">
            <span class="status-label" :class="statusClass(row.status)"
              ><span class="status-dot" /><span class="status-word">{{ sessionStatusWord(row.status) }}</span></span
            >
            <span v-if="row.place">{{ t.place[row.place] }}</span>
            <AgeWord v-if="row.quietMs !== undefined" class="age" :ms="row.quietMs" />
          </span>
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.age {
  margin-left: auto;
}
</style>
