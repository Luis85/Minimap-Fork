<script setup lang="ts">
/** Der Anfang der Seite (remote-control/208): in welchem Projekt es weitergeht. Ein geschlossenes öffnet der Rechner. */
import { FileText, Folder, FolderOpen, Layers } from '@lucide/vue'
import { computed } from 'vue'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { treesOf } from '../../sessions/tree'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import GroupTitle from '../ui/GroupTitle.vue'
import LoadingState from '../ui/LoadingState.vue'
import RowButton from '../ui/RowButton.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'
import ProjectRow from './ProjectRow.vue'
import ResumeButton from './ResumeButton.vue'

const t = useRemoteText()
const { online, device } = useConnection()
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
    <template #header>
      <ScreenTop :title="t.projects.choose" root>{{ online ? t.isConnected : t.disconnected }}</ScreenTop>
    </template>
    <ScreenContent>
      <ResumeButton
        v-if="place"
        :title="place.title"
        :project="place.project"
        :disabled="!place.ready || !!opening"
        @resume="resume"
      />
      <LoadingState v-if="!known" :failed="failed" @retry="refresh" />
      <ViewEmpty
        v-else-if="!open.length"
        :icon="Folder"
        :title="t.noProject"
        :text="closed.length ? t.projects.pickOne : t.projects.none"
      />
      <section v-if="open.length" class="-mx-2" aria-labelledby="open-projects">
        <GroupTitle id="open-projects">{{ t.projects.open }}</GroupTitle>
        <ul class="m-0 list-none p-0">
          <ProjectRow
            v-for="{ id, name } in open"
            :key="id"
            :name="name"
            :icon="FolderOpen"
            :chosen="name === chosen"
            :waiting="waitingIn(name)"
            :calm="t.projects.calm"
            :disabled="!!opening"
            :opening="opening === id"
            :problem="problem?.id === id ? problem.reason : undefined"
            @pick="pick(id)"
          />
          <ProjectRow
            :name="t.allProjects"
            :icon="Layers"
            :chosen="!chosen"
            :waiting="waiting.length"
            :calm="t.projects.mixed"
            :disabled="!!opening"
            @pick="pick('')"
          />
        </ul>
      </section>
      <div v-if="open.length && !device.served" class="-mx-2 mt-4">
        <RowButton :title="t.reports.title" :icon="FileText" @click="navigation.openPages()" />
      </div>
      <section v-if="closed.length" class="-mx-2" aria-labelledby="closed-projects">
        <GroupTitle id="closed-projects">{{ t.projects.closed }}</GroupTitle>
        <ul class="m-0 list-none p-0">
          <ProjectRow
            v-for="{ id, name } in closed"
            :key="id"
            :name="name"
            :icon="Folder"
            :chosen="name === chosen && !open.some((one) => one.name === name)"
            :calm="t.projects.onTap"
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
