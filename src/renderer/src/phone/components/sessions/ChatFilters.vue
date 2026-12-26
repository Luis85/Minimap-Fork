<script setup lang="ts">
/** Über der Übersicht der Chats: wonach sie gruppiert und sortiert und welches Projekt sie zeigt. */
import { ArrowDownUp, Rows3 } from '@lucide/vue'
import { computed } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { chatGroupings, chatSorts, type ChatOrder } from '../../sessions/session-groups'
import FilterChip from '../ui/FilterChip.vue'
import ProjectFilter from '../ui/ProjectFilter.vue'

defineProps<{ projects: string[] }>()
const project = defineModel<string>('project', { required: true })
const order = defineModel<ChatOrder>('order', { required: true })
const t = useRemoteText()
const groups = computed(() => chatGroupings.map((value) => ({ value, name: t.value.chats.groups[value] })))
const sorts = computed(() => chatSorts.map((value) => ({ value, name: t.value.chats.sorts[value] })))
const change = (part: Partial<ChatOrder>): void => void (order.value = { ...order.value, ...part })
</script>

<template>
  <div class="chips" role="group" :aria-label="t.chats.view">
    <FilterChip
      :label="t.chats.group"
      :value="order.group"
      :options="groups"
      always
      named
      @pick="change({ group: $event ?? 'status' })"
    >
      <template #icon><Rows3 :size="16" aria-hidden="true" /></template>
    </FilterChip>
    <FilterChip
      :label="t.chats.sort"
      :value="order.sort"
      :options="sorts"
      always
      named
      @pick="change({ sort: $event ?? 'newest' })"
    >
      <template #icon><ArrowDownUp :size="16" aria-hidden="true" /></template>
    </FilterChip>
    <ProjectFilter v-model="project" :projects="projects" />
  </div>
</template>
