<script setup lang="ts">
/** Die Pull Requests der offenen Projekte und wie alt ihr Abgleich mit GitHub ist. */
import { computed } from 'vue'
import type { RemotePull, RemotePullList } from '../../../../shared/remote-pulls'
import { usePrMessages } from '../../composables/use-pr-messages'
import { useRemoteText } from '../composables/use-remote-text'
import { pullFilters, shownPulls, type PullFilter } from '../pull-list'
import { stateWords } from '../pull-words'
import AgeWord from './AgeWord.vue'

/** Ohne `list` ist die erste noch unterwegs, mit `failed` ließ sie sich nicht lesen. */
const props = defineProps<{ list: RemotePullList | undefined; failed: boolean; selected: string | undefined }>()
defineEmits<{ open: [pull: RemotePull]; retry: [] }>()
const filter = defineModel<PullFilter>('filter', { required: true })
const chosen = defineModel<string>('project', { required: true })
const t = useRemoteText()
const messages = usePrMessages()
const names = computed(() => [...new Set(props.list?.projects.map(({ name }) => name))])
/** Schließt das gewählte Projekt, stehen wieder alle da statt einer leeren Liste. */
const project = computed({
  get: () => (names.value.includes(chosen.value) ? chosen.value : ''),
  set: (name) => (chosen.value = name)
})
const rows = computed(() => shownPulls(props.list?.rows ?? [], filter.value, project.value))
const states = computed(() => props.list?.projects.filter(({ name }) => !project.value || name === project.value) ?? [])
</script>

<template>
  <header class="top">
    <h1>{{ t.tabs.pulls }}</h1>
  </header>
  <div class="scroll">
    <template v-if="list">
      <select v-if="names.length > 1" v-model="project" class="project" :aria-label="t.project">
        <option value="">{{ t.allProjects }}</option>
        <option v-for="name in names" :key="name">{{ name }}</option>
      </select>
      <div v-if="list.rows.length" class="segmented" role="group" :aria-label="messages.pullRequests.filter">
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
      <ul class="synced">
        <li v-for="(state, index) in states" :key="index">
          <b v-if="states.length > 1">{{ state.name }}</b>
          <span v-if="state.problem">{{ t.pulls.problem[state.problem] }}</span>
          <span v-else-if="state.syncedMs === undefined">{{ t.pulls.neverSynced }}</span>
          <span v-else>{{ messages.pullRequests.synced }} <AgeWord :ms="state.syncedMs" /></span>
        </li>
      </ul>
      <p v-if="!list.projects.length" class="empty">{{ t.noProject }}</p>
      <p v-else-if="!list.rows.length" class="empty">{{ t.pulls.empty }}</p>
      <p v-else-if="!rows.length" class="empty">{{ messages.pullRequests.noResults }}</p>
      <ul v-else class="rows">
        <li v-for="pull in rows" :key="pull.id">
          <button
            type="button"
            class="row-button"
            :aria-current="selected === pull.id || undefined"
            @click="$emit('open', pull)"
          >
            <span class="row-title">{{ pull.title }}</span>
            <span class="row-meta">
              <span>{{ pull.number === undefined ? pull.project : `#${pull.number} ${pull.project}` }}</span>
              <span
                v-for="word in stateWords(pull, messages.pullRequests, t.pulls)"
                :key="word.text"
                :class="{ bad: word.bad }"
                >{{ word.text }}</span
              >
              <AgeWord v-if="pull.quietMs !== undefined" class="age" :ms="pull.quietMs" />
            </span>
          </button>
        </li>
      </ul>
    </template>
    <div v-else-if="failed" class="empty">
      <p role="alert">{{ t.pulls.unread }}</p>
      <button type="button" class="button" @click="$emit('retry')">{{ t.retry }}</button>
    </div>
    <p v-else class="empty" role="status">{{ t.loading }}</p>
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

.bad {
  color: var(--red);
}

.age {
  margin-left: auto;
}
</style>
