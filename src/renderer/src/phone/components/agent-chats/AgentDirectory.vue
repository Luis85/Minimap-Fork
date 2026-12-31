<script setup lang="ts">
import { computed, useId } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import SheetTabs from '../ui/SheetTabs.vue'
import AgentSearch from './AgentSearch.vue'
import AgentStart from './AgentStart.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'

import { usePhone } from '../../composables/use-phone'
import type { AgentFilter, ChatProject } from '../../inbox/agent-chats'
import type { RemoteInboxRow } from '../../../../../shared/remote/inbox'
import AgentSections from './AgentSections.vue'
const projectId = defineModel<string>('projectId', { required: true })
const panel = useId()
const tabs = ['all', 'unread', 'questions'] as const
const filter = defineModel<AgentFilter>('filter', { required: true })
const { projects } = usePhone().inbox
const props = defineProps<{
  project: ChatProject | undefined
  rows: RemoteInboxRow[]
}>()
defineEmits<{ pick: [address: string]; open: [row: RemoteInboxRow]; started: [id: string] }>()

const t = useRemoteText()
const words = computed(() => t.value.chats.people)
const captions = computed(() => ({ ...words.value, questions: words.value.questionTab }))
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
            @open="$emit('open', $event)" /></template
      ></ScreenTop>
      <select
        v-if="chooseProject"
        v-model="projectId"
        class="mx-4 min-w-0 min-h-11 rounded-xl bg-elevated px-3"
        :aria-label="t.project"
      >
        <option value="" disabled>{{ project?.name ?? t.project }}</option>
        <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option>
      </select>
      <div class="px-2">
        <SheetTabs v-model="filter" :tabs="tabs" :words="captions" :label="words.agents" :panel="panel" />
      </div>
    </template>
    <ScreenContent>
      <div :id="panel" role="tabpanel" :aria-label="captions[filter]">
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
