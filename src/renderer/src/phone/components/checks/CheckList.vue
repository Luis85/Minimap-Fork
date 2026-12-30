<script setup lang="ts">
/** Die Checks der offenen Projekte (checks/14). Einen neuen entwickelt ein Agent. */
import UButton from '@nuxt/ui/components/Button.vue'
import { Bot } from '@lucide/vue'
import { computed } from 'vue'
import { useChosenProject } from '../../composables/use-chosen-project'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenDock from '../frame/ScreenDock.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import LoadingState from '../ui/LoadingState.vue'
import NoProject from '../ui/NoProject.vue'
import CheckTeam from './CheckTeam.vue'

const t = useRemoteText()
const { navigation, checks } = usePhone()
const { online, device } = useConnection()
const { projects, failed, refresh } = checks
const chosen = useChosenProject(() => (projects.value ?? []).map(({ name }) => name))
/** Nur die des gewählten Projekts. */
const shown = computed(() => (projects.value ?? []).filter(({ name }) => !chosen.value || name === chosen.value))
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="t.checks.title" @back="navigation.go({ tab: 'device' }, 'checks')">
        <span v-if="chosen" class="truncate">{{ chosen }}</span>
      </ScreenTop>
    </template>
    <ScreenContent>
      <LoadingState v-if="!projects" :text="t.waits.projectChecks" form="rows" :failed="failed" @retry="refresh" />
      <NoProject v-else-if="!projects.length" />
      <CheckTeam v-for="project in shown" :key="project.id" :project="project" :named="shown.length > 1" />
    </ScreenContent>
    <template v-if="device.start && projects?.length" #footer>
      <ScreenDock choice>
        <UButton :icon="Bot" :disabled="!online" @click="navigation.talkAbout(t.checks.developText)">{{
          t.checks.develop
        }}</UButton>
      </ScreenDock>
    </template>
  </ScreenView>
</template>
