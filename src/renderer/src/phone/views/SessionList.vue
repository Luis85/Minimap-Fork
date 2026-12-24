<script setup lang="ts">
/** Die laufenden Sessions, nach Status gruppiert: Was dich braucht, steht oben. */
import { computed, ref } from 'vue'
import { Lock } from '@lucide/vue'
import type { RemoteRow } from '../../../../shared/remote'
import NativeProviderMark from '../../components/sessions/NativeProviderMark.vue'
import { statusClass, statusCountWord, waitingWord } from '../../sessions/status'
import { formatWait } from '../../util/format'
import { useRemoteText } from '../composables/use-remote-text'
import { isReadOnly, projectsOf, providerOf, sessionGroups } from '../session-groups'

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
function waitingFor(row: RemoteRow): string | undefined {
  const word = waitingWord(row)
  return word && word.charAt(0).toUpperCase() + word.slice(1)
}
/** Die Dauer kommt vom Rechner, gezählt wird ab jetzt: So stört eine falsch gehende Uhr des Handys nicht. */
function age(quietMs: number): string {
  const now = Date.now()
  return formatWait(now - quietMs, now)
}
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
          <button
            type="button"
            class="row-button"
            :aria-current="selected === row.id || undefined"
            @click="$emit('open', row)"
          >
            <span class="row-title">{{ row.title }}</span>
            <span v-if="waitingFor(row)" class="waiting">{{ waitingFor(row) }}</span>
            <span class="row-meta">
              <span class="word"><NativeProviderMark :provider="providerOf(row)" />{{ row.project }}</span>
              <span v-if="row.place || isReadOnly(row)" class="word"
                ><Lock v-if="isReadOnly(row)" :size="13" role="img" :aria-label="t.readOnly" />{{
                  row.place && t.place[row.place]
                }}</span
              >
              <span v-if="row.quietMs !== undefined" class="age">{{ age(row.quietMs) }}</span>
            </span>
          </button>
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

.waiting {
  display: block;
  margin-top: 2px;
  font-size: var(--text-m);
}

.age {
  margin-left: auto;
}
</style>
