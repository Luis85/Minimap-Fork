<script setup lang="ts">
/** Die Sessions, nach Status gruppiert: Was dich braucht, steht oben. */
import { computed, useTemplateRef } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import AppIcon from '../../components/ui/AppIcon.vue'
import { sessionStatusWord, statusClass } from '../../sessions/status'
import { useConnection } from '../composables/use-connection'
import { useProjectFilter } from '../composables/use-project-filter'
import { useRemoteText } from '../composables/use-remote-text'
import { createRow, useRowFocus } from '../composables/use-view-focus'
import { leading, projectsOf, sessionGroups } from '../session-groups'
import LoadingState from './LoadingState.vue'
import SessionRow from './SessionRow.vue'
import ViewHeader from './ViewHeader.vue'

/** Ohne `rows` ist die erste Liste noch unterwegs. */
const props = defineProps<{ rows: RemoteRow[] | undefined; failed: boolean; selected: string | undefined }>()
defineEmits<{ open: [row: RemoteRow]; create: []; retry: [] }>()
const chosen = defineModel<string>('project', { required: true })
const t = useRemoteText()
useRowFocus(useTemplateRef('create'), () => createRow)
const { online } = useConnection()
const projects = computed(() => projectsOf(props.rows ?? []))
const project = useProjectFilter(() => projects.value, chosen)
const groups = computed(() =>
  sessionGroups((props.rows ?? []).filter((row) => !project.value || row.project === project.value))
)
/** Der Filter blendet aus, was in anderen Projekten wartet; die Zahl am Reiter zählt es mit. */
const elsewhere = computed(() => {
  if (!project.value) return 0
  return (props.rows ?? []).filter((row) => row.status === 'needs-you' && row.project !== project.value).length
})
</script>

<template>
  <ViewHeader :title="t.tabs.sessions" root>
    <span v-if="projects.length > 1" class="truncate">{{ project || t.allProjects }}</span>
    <span v-if="elsewhere" class="status-needs-you status-word">{{ t.elsewhere(elsewhere) }}</span>
    <template v-if="projects.length > 1" #pick>
      <select v-model="project" :aria-label="t.project">
        <option value="">{{ t.allProjects }}</option>
        <option v-for="name in projects" :key="name">{{ name }}</option>
      </select>
    </template>
    <template #end>
      <button
        ref="create"
        type="button"
        class="icon-button"
        :aria-label="t.newIdea"
        :disabled="!online"
        @click="$emit('create')"
      >
        <AppIcon name="plus" />
      </button>
    </template>
  </ViewHeader>
  <div class="scroll">
    <LoadingState v-if="!rows" :failed="failed" @retry="$emit('retry')" />
    <p v-else-if="!groups.length" class="empty">{{ t.noSessions }}</p>
    <section v-for="group in groups" :key="group.status" :class="statusClass(group.status)">
      <h2 class="status-label">
        <span class="status-dot" /><span class="status-word"
          >{{ leading(sessionStatusWord(group.status)) }} · {{ group.rows.length }}</span
        >
      </h2>
      <ul class="rows">
        <li v-for="row in group.rows" :key="row.id">
          <SessionRow :row="row" :selected="selected === row.id" @open="$emit('open', row)" />
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
h2 {
  display: flex;
}
</style>
