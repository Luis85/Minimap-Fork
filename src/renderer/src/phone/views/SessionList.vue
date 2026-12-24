<script setup lang="ts">
/** Die laufenden Sessions, nach Status gruppiert: Was dich braucht, steht oben. */
import { computed, ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import { statusClass, statusCountWord } from '../../sessions/status'
import { useRemoteText } from '../composables/use-remote-text'
import { projectsOf, sessionGroups } from '../session-groups'
import SessionRow from './SessionRow.vue'

/** Ohne `rows` ist die erste Liste noch unterwegs. */
const props = defineProps<{ rows: RemoteRow[] | undefined; selected: string | undefined }>()
defineEmits<{ open: [row: RemoteRow] }>()
const t = useRemoteText()
const projects = computed(() => projectsOf(props.rows ?? []))
const chosen = ref('')
/** Endet die letzte Session des gewählten Projekts, stehen wieder alle da statt einer leeren Liste. */
const project = computed({
  get: () => (projects.value.includes(chosen.value) ? chosen.value : ''),
  set: (name) => (chosen.value = name)
})
const groups = computed(() =>
  sessionGroups((props.rows ?? []).filter((row) => !project.value || row.project === project.value))
)
</script>

<template>
  <header class="top">
    <h1>{{ t.tabs.sessions }}</h1>
  </header>
  <div class="scroll">
    <select v-if="projects.length > 1" v-model="project" class="project" :aria-label="t.project">
      <option value="">{{ t.allProjects }}</option>
      <option v-for="name in projects" :key="name">{{ name }}</option>
    </select>
    <p v-if="rows && !groups.length" class="empty">{{ t.noSessions }}</p>
    <section v-for="group in groups" :key="group.status" :class="statusClass(group.status)">
      <h2 class="status-label">
        <span class="status-dot" /><span class="status-word"
          >{{ group.rows.length }} {{ statusCountWord(group.status, group.rows.length) }}</span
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

.project {
  width: 100%;
}
</style>
