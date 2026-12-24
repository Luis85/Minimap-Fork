<script setup lang="ts">
/** Projekt und Auswahl der Liste. Das Projekt steht erst ab zweien zur Wahl. */
import { usePrMessages } from '../../composables/use-pr-messages'
import { useRemoteText } from '../composables/use-remote-text'
import { pullFilters, type PullFilter } from '../pull-list'

/** `empty`: Es gibt nichts zu filtern. */
defineProps<{ projects: string[]; empty: boolean }>()
const filter = defineModel<PullFilter>('filter', { required: true })
const project = defineModel<string>('project', { required: true })
const t = useRemoteText()
const messages = usePrMessages()
</script>

<template>
  <select v-if="projects.length > 1" v-model="project" class="project" :aria-label="t.project">
    <option value="">{{ t.allProjects }}</option>
    <option v-for="name in projects" :key="name">{{ name }}</option>
  </select>
  <div v-if="!empty" class="segmented" role="group" :aria-label="messages.pullRequests.filter">
    <button
      v-for="name in pullFilters"
      :key="name"
      type="button"
      :aria-pressed="filter === name"
      @click="filter = name"
    >
      {{ messages.pullRequests.filters[name] }}
    </button>
  </div>
</template>

<style scoped>
.project {
  width: 100%;
  margin-bottom: 8px;
}

.segmented {
  display: flex;
  margin-bottom: 6px;
}

.segmented > button {
  flex: 1;
  padding: 0 4px;
}
</style>
