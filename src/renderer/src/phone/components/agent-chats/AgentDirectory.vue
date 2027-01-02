<script setup lang="ts">
import { computed } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import FilterChip from '../ui/FilterChip.vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { useConnection } from '../../composables/use-connection'
import { ListFilter, Folder, Plus } from '@lucide/vue'
import AgentSearch from './AgentSearch.vue'
import AgentStart from './AgentStart.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import StaleNotice from '../ui/StaleNotice.vue'
import ScreenView from '../frame/ScreenView.vue'

import { usePhone } from '../../composables/use-phone'
import type { AgentFilter, ChatProject } from '../../inbox/agent-chats'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import AgentSections from './AgentSections.vue'
const projectId = defineModel<string>('projectId', { required: true })
const filters = ['all', 'unread', 'questions'] as const
const filter = defineModel<AgentFilter>('filter', { required: true })
const { projects, failed, refresh } = usePhone().inbox
const props = defineProps<{
  project: ChatProject | undefined
  rows: RemoteInboxRow[]
}>()
const { device, online } = useConnection()
const canCreate = computed(() => props.project && device.value.start && device.value.control)
defineEmits<{ create: []; pick: [address: string]; open: [row: RemoteInboxRow]; started: [id: string] }>()

const t = useRemoteText()
const words = computed(() => t.value.chats.people)
const captions = computed(() => ({ ...words.value, questions: words.value.questionTab }))
const options = computed(() => filters.map((value) => ({ value, name: captions.value[value] })))
const choices = computed(() => projects.value.map((p) => ({ value: p.id, name: p.name })))
const title = computed(() => props.project?.name || words.value.agents)
const chooseProject = computed(() => projects.value.length > 1 || !props.project)
</script>
<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="title" root
        ><span v-if="project">{{ words.agents }}</span>
        <template #end
          ><AgentSearch
            v-if="project"
            :key="project.id"
            :project="project"
            :rows="rows"
            @pick="$emit('pick', $event)"
            @open="$emit('open', $event)" />
          <UButton
            v-if="canCreate"
            :icon="Plus"
            square
            color="neutral"
            variant="ghost"
            :aria-label="t.agents.create"
            :disabled="!online"
            @click="$emit('create')" /></template
      ></ScreenTop>
      <div class="chips" role="group" :aria-label="t.chats.view">
        <FilterChip
          :label="words.filter"
          :value="filter"
          :options="options"
          always
          named
          @pick="filter = $event ?? 'all'"
        >
          <template #icon><ListFilter :size="16" aria-hidden="true" /></template>
        </FilterChip>
        <FilterChip
          v-if="chooseProject"
          :label="t.project"
          :value="project?.id"
          :options="choices"
          always
          named
          @pick="projectId = $event ?? ''"
        >
          <template #icon><Folder :size="16" aria-hidden="true" /></template>
        </FilterChip>
      </div>
    </template>
    <ScreenContent>
      <StaleNotice :stale="failed" @retry="refresh" />
      <div role="region" :aria-label="captions[filter]">
        <AgentSections
          v-if="project"
          :key="project.id"
          :project="project"
          :rows="rows"
          :filter="filter"
          @pick="$emit('pick', $event)"
          @open="$emit('open', $event)"
        />
      </div>
    </ScreenContent>
    <template #footer
      ><AgentStart
        v-if="project"
        :key="project.id"
        :project="project"
        :primary="false"
        @started="$emit('started', $event)"
    /></template>
  </ScreenView>
</template>
