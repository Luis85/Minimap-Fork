<script setup lang="ts">
/** Der Anfang der Seite (remote-control/208): in welchem Projekt es weitergeht. Ein geschlossenes öffnet der Rechner. */
import { computed } from 'vue'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { treesOf } from '../../sessions/tree'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenHeader from '../frame/ScreenHeader.vue'
import ScreenView from '../frame/ScreenView.vue'
import LoadingState from '../ui/LoadingState.vue'
import ProjectRow from './ProjectRow.vue'
import ResumeRow from './ResumeRow.vue'

const t = useRemoteText()
const { online } = useConnection()
const { navigation, projects, sessions, last } = usePhone()
const { place, resume } = last
const { known, failed, open, closed, name: chosen, opening, problem, choose, refresh } = projects
const waiting = computed(() => treesOf(sessions.rows.value ?? []).filter(({ front }) => front.status === 'needs-you'))
const waitingIn = (name: string): number => waiting.value.filter(({ front }) => front.project === name).length

async function pick(id: string): Promise<void> {
  // Wer beim Öffnen schon weiterging, bleibt dort.
  if ((await choose(id)) && navigation.route.value.tab === 'home') navigation.go({ tab: 'chats' })
}
</script>

<template>
  <ScreenView>
    <template #header><ScreenHeader :title="t.tabs.home" root /></template>
    <ScreenContent>
      <ResumeRow
        v-if="place"
        :title="place.title"
        :project="place.project"
        :disabled="!place.ready || !!opening"
        @resume="resume"
      />
      <LoadingState v-if="!known" :failed="failed" @retry="refresh" />
      <p v-else-if="!known.length" class="empty">{{ t.noProject }}</p>
      <ul v-if="open.length" class="rows">
        <ProjectRow
          :name="t.allProjects"
          :chosen="!chosen"
          :waiting="waiting.length"
          :disabled="!!opening"
          @pick="pick('')"
        />
        <ProjectRow
          v-for="{ id, name } in open"
          :key="id"
          :name="name"
          :chosen="name === chosen"
          :waiting="waitingIn(name)"
          :disabled="!!opening"
          :opening="opening === id"
          :problem="problem?.id === id ? problem.reason : undefined"
          @pick="pick(id)"
        />
      </ul>
      <section v-if="closed.length" aria-labelledby="closed-projects">
        <h2 id="closed-projects">{{ t.projects.closed }}</h2>
        <ul class="rows">
          <ProjectRow
            v-for="{ id, name } in closed"
            :key="id"
            :name="name"
            :chosen="name === chosen && !open.some((one) => one.name === name)"
            :disabled="!online || !!opening"
            :opening="opening === id"
            :problem="problem?.id === id ? problem.reason : undefined"
            @pick="pick(id)"
          />
        </ul>
      </section>
    </ScreenContent>
  </ScreenView>
</template>
