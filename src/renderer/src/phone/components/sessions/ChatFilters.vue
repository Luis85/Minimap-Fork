<script setup lang="ts">
/** Über der Übersicht der Chats: wonach sie gruppiert und sortiert und welches Projekt sie zeigt. */
import { ArrowDownUp, Check, GripVertical, Plus, Rows3 } from '@lucide/vue'
import { computed } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { chatGroupings, chatSorts, groupSpot, type ChatOrder } from '../../sessions/session-groups'
import FilterChip from '../ui/FilterChip.vue'
import ProjectFilter from '../ui/ProjectFilter.vue'

defineProps<{
  projects: string[]
  /** Eigene Gruppen lassen sich hier anlegen. */
  grouping: boolean
  /** Es gibt etwas umzustellen. */
  movable: boolean
}>()
defineEmits<{ create: [] }>()
const project = defineModel<string>('project', { required: true })
const order = defineModel<ChatOrder>('order', { required: true })
const ordering = defineModel<boolean>('ordering', { required: true })
const t = useRemoteText()
const groups = computed(() => chatGroupings.map((value) => ({ value, name: t.value.chats.groups[value] })))
const sorts = computed(() => chatSorts.map((value) => ({ value, name: t.value.chats.sorts[value] })))
const change = (part: Partial<ChatOrder>): void => void (order.value = { ...order.value, ...part })
</script>

<template>
  <div class="chips" role="group" :aria-label="t.chats.view">
    <button v-if="movable" type="button" class="create" :aria-pressed="ordering" @click="ordering = !ordering">
      <component :is="ordering ? Check : GripVertical" :size="16" aria-hidden="true" />{{
        ordering ? t.chats.arranged : t.chats.arrange
      }}
    </button>
    <FilterChip
      :label="t.chats.group"
      :value="order.group"
      :options="groups"
      always
      named
      @pick="change({ group: $event ?? 'none' })"
    >
      <template #icon><Rows3 :size="16" aria-hidden="true" /></template>
    </FilterChip>
    <button
      v-if="grouping && order.group === 'own'"
      :id="groupSpot({})"
      type="button"
      class="create"
      @click="$emit('create')"
    >
      <Plus :size="16" aria-hidden="true" />{{ t.groups.create }}
    </button>
    <FilterChip
      :label="t.chats.sort"
      :value="order.sort"
      :options="sorts"
      always
      named
      @pick="change({ sort: $event ?? 'own' })"
    >
      <template #icon><ArrowDownUp :size="16" aria-hidden="true" /></template>
    </FilterChip>
    <ProjectFilter v-model="project" :projects="projects" />
  </div>
</template>

<style scoped>
/* So hoch wie die Filter daneben; der Finger trifft auch knapp daneben. */
.create {
  position: relative;
  display: inline-flex;
  flex: none;
  gap: 6px;
  align-items: center;
  height: 34px;
  padding: 0 12px;
  color: inherit;
  font-size: var(--text-m);
  white-space: nowrap;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-round);
  cursor: pointer;
}

.create::after {
  position: absolute;
  inset: -6px 0;
  content: '';
}
</style>
