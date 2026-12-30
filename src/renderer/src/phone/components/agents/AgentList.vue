<script setup lang="ts">
/** Die Agenten der offenen Projekte. */
import { computed } from 'vue'
import { useChosenProject } from '../../composables/use-chosen-project'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { createRow } from '../../composables/use-view-focus'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import NoProject from '../ui/NoProject.vue'
import LoadingState from '../ui/LoadingState.vue'
import AgentTeam from './AgentTeam.vue'

const t = useRemoteText()
const { navigation, agents } = usePhone()
const { projects, failed, refresh } = agents
const chosen = useChosenProject(() => (projects.value ?? []).map(({ name }) => name))
/** Nur die des gewählten Projekts. */
const shown = computed(() => (projects.value ?? []).filter(({ name }) => !chosen.value || name === chosen.value))
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="t.agents.title" @back="navigation.go({ tab: 'device' }, createRow)">
        <span v-if="chosen" class="truncate">{{ chosen }}</span>
      </ScreenTop>
    </template>
    <ScreenContent>
      <LoadingState v-if="!projects" :text="t.waits.agents" form="rows" :failed="failed" @retry="refresh" />
      <NoProject v-else-if="!projects.length" />
      <AgentTeam v-for="project in shown" :key="project.id" :project="project" />
    </ScreenContent>
  </ScreenView>
</template>
