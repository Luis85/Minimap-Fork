<script setup lang="ts">
/** Die Agenten der offenen Projekte. Anlegen darf nur ein Gerät mit beiden Rechten. */
import UButton from '@nuxt/ui/components/Button.vue'
import { Bot, Plus } from '@lucide/vue'
import { computed } from 'vue'
import { agentKey } from '../../composables/use-agents'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useProjectFilter } from '../../composables/use-project-filter'
import { useRemoteText } from '../../composables/use-remote-text'
import { createRow } from '../../composables/use-view-focus'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'
import GroupTitle from '../ui/GroupTitle.vue'
import NoProject from '../ui/NoProject.vue'
import LoadingState from '../ui/LoadingState.vue'
import ViewEmpty from '../ui/ViewEmpty.vue'
import AgentRow from './AgentRow.vue'

const t = useRemoteText()
const { online, device } = useConnection()
const { navigation, agents } = usePhone()
const { projects, failed, refresh } = agents
const { chosen } = useProjectFilter(() => (projects.value ?? []).map(({ name }) => name))
/** Nur die des gewählten Projekts. */
const shown = computed(() => (projects.value ?? []).filter(({ name }) => !chosen.value || name === chosen.value))
const allowed = computed(() => device.value.control && device.value.start)
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="t.agents.title" @back="navigation.go({ tab: 'device' }, createRow)">
        <span class="truncate">{{ chosen || t.allProjects }}</span>
      </ScreenTop>
    </template>
    <ScreenContent>
      <LoadingState v-if="!projects" :failed="failed" @retry="refresh" />
      <NoProject v-else-if="!projects.length" />
      <section v-for="{ id: project, name, team } in shown" :key="project" class="-mx-2">
        <div class="flex items-end justify-between gap-2">
          <GroupTitle class="min-w-0 wrap-anywhere">{{ name }}</GroupTitle>
          <UButton
            v-if="allowed && team"
            class="-mb-2"
            square
            :icon="Plus"
            color="neutral"
            variant="ghost"
            :aria-label="`${t.agents.create}: ${name}`"
            :disabled="!online"
            @click="navigation.openAgent({ project })"
          />
        </div>
        <p v-if="!team" class="m-0 px-3 text-sm text-warning" role="status">{{ t.agents.unread }}</p>
        <ViewEmpty v-else-if="!team.agents.length && !team.broken.length" :icon="Bot" :title="t.agents.empty" />
        <ul v-else class="m-0 list-none p-0">
          <li v-for="agent in team.agents" :key="agent.id">
            <AgentRow
              :agent="agent"
              :row="agentKey({ project, id: agent.id })"
              @click="navigation.openAgent({ project, id: agent.id })"
            />
          </li>
          <li
            v-for="file in team.broken"
            :key="file"
            class="flex flex-wrap justify-between gap-x-4 gap-y-1 px-3 py-3 text-sm wrap-anywhere"
          >
            <span>{{ file }}</span><span class="text-error">{{ t.agents.broken }}</span>
          </li>
        </ul>
      </section>
    </ScreenContent>
  </ScreenView>
</template>
