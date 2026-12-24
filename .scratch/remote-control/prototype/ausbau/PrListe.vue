<script setup lang="ts">
/** Die Pull Requests aller offenen Projekte, die jüngste Änderung zuerst. */
import { computed, ref } from 'vue'
import { usePrMessages } from '@src/renderer/src/composables/use-pr-messages'
import { ciOf, type RemotePr } from './modell'
import { useRemote } from './steuerung'

const { route, go, prs, sessions, projects, texte } = useRemote()
const t = usePrMessages()
const filters = ['all', 'mine', 'review', 'blocked'] as const
const filter = ref<(typeof filters)[number]>('all')
const project = ref('')
const matches: Record<(typeof filters)[number], (pr: RemotePr) => boolean> = {
  all: () => true,
  mine: (pr) => pr.mine,
  review: (pr) => pr.stage === 'in-review',
  blocked: (pr) => !!pr.blocked
}
const rows = computed(() =>
  prs
    .filter((pr) => matches[filter.value](pr) && (!project.value || pr.project === project.value))
    .sort((a, b) => a.ago - b.ago)
)
const running = (pr: RemotePr): number => sessions.filter((session) => session.pr === pr.number).length
const sessionsWord = (count: number): string => (count === 1 ? '1 Session' : `${count} Sessions`)
</script>

<template>
  <header class="top">
    <h1>{{ texte.tabs.prs }}</h1>
  </header>
  <div class="scroll">
    <select v-if="projects.length > 1" v-model="project" class="project" :aria-label="texte.project">
      <option value="">{{ texte.allProjects }}</option>
      <option v-for="name in projects" :key="name">{{ name }}</option>
    </select>
    <div v-if="prs.length" class="segmented" role="group" :aria-label="t.pullRequests.filter">
      <button v-for="name in filters" :key="name" type="button" :aria-pressed="filter === name" @click="filter = name">
        {{ t.pullRequests.filters[name] }}
      </button>
    </div>
    <p v-if="!prs.length" class="empty">{{ texte.noPrs }}</p>
    <p v-else-if="!rows.length" class="empty">{{ t.pullRequests.noResults }}</p>
    <ul v-else class="rows">
      <li v-for="pr in rows" :key="pr.number">
        <button
          type="button"
          class="row-button"
          :aria-current="route.pr === pr.number || undefined"
          @click="go({ tab: 'prs', pr: pr.number, prTab: 'overview' })"
        >
          <span class="row-title">{{ pr.title }}</span>
          <span class="row-meta"
            ><span class="parts">
            <span>#{{ pr.number }} {{ pr.project }}</span>
            <span>{{ t.pullRequests.stages[pr.stage] }}</span>
            <span :class="{ bad: ciOf(pr) === 'failed' }">{{ texte.ci[ciOf(pr)] }}</span>
            <span v-if="pr.blocked">{{ pr.blocked }}</span>
            <span v-if="running(pr)">{{ sessionsWord(running(pr)) }}</span>
            </span><span class="end">{{ texte.minutes(pr.ago) }}</span>
          </span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.project {
  width: 100%;
  margin-bottom: 8px;
}

.segmented {
  margin-bottom: 6px;
}

.segmented > button {
  flex: 1;
  padding: 0 4px;
}
</style>
