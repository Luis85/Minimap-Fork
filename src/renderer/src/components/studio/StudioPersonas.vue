<script setup lang="ts">
import { computed, watch } from 'vue'
import { fileReasonText } from '../../../../shared/file-problem'
import { useMessages } from '../../composables/use-i18n'
import { usePersonasStore } from '../../stores/personas'
import { useEnvironmentStore } from '../../stores/environment'
import PersonaVersions from './PersonaVersions.vue'
import PersonaEditor from './PersonaEditor.vue'
import AppIcon from '../ui/AppIcon.vue'

import { useResearchPoolStore } from '../../stores/research-pool'
defineEmits<{ notes: [id: string, create: boolean] }>()
const pool = useResearchPoolStore()
const store = usePersonasStore()
const env = useEnvironmentStore()
const t = useMessages()
const words = computed(() => t.value.studio.personas)
const common = computed(() => t.value.studio.pool)
const unavailable = computed(() => pool.pending || store.pending || !!pool.error)
const noteCount = computed(() => {
  const id = store.selected?.profile.id
  return id ? pool.notes.filter((n) => n.personaIds?.includes(id)).length : 0
})
const fields = ['role', 'goal', 'conditions'] as const
const error = computed(() => {
  const reason = store.error
  if (!reason) return ''
  if (reason === 'unavailable') return common.value.error.unavailable
  if (reason === 'changed') return words.value.conflict
  return fileReasonText(reason, t.value.failures.file)
})
watch(
  () => env.environment?.path,
  () => void store.load(),
  { immediate: true }
)
</script>
<template>
  <p v-if="error" role="alert">{{ error }}</p>
  <PersonaEditor v-if="store.draft" />
  <article v-else-if="store.selected">
    <button
      class="text-button"
      type="button"
      data-persona-list
      :disabled="store.pending"
      @click="store.selected = undefined"
    >
      {{ common.list }}
    </button>
    <h3>{{ store.selected.profile.name }}</h3>
    <span class="quiet">{{ common.identifier }} {{ store.selected.profile.id }}</span>
    <dl>
      <template v-for="field in fields" :key="field">
        <dt>{{ words[field] }}</dt>
        <dd>{{ store.selected.profile[field] }}</dd>
      </template>
    </dl>
    <PersonaVersions :key="store.selected.version" :history="store.history(store.selected)" />
    <button class="button" :disabled="store.pending" type="button" data-persona-edit @click="store.edit()">
      {{ words.edit }}
    </button>
    <button
      type="button"
      class="button"
      data-persona-add-note
      :disabled="unavailable"
      @click="$emit('notes', store.selected.profile.id, true)"
    >
      {{ common.add }}
    </button>
    <button
      type="button"
      class="text-button"
      data-persona-notes
      :disabled="unavailable"
      @click="$emit('notes', store.selected.profile.id, false)"
    >
      {{ common.count(noteCount) }}
    </button>
  </article>
  <p v-else-if="store.pending" role="status">{{ common.loading }}</p>
  <button v-else-if="error" type="button" class="button" @click="store.load()">{{ common.retry }}</button>
  <template v-else>
    <p v-if="!store.items.length">{{ words.empty }}</p>
    <button type="button" class="button primary" data-persona-new @click="store.edit()">
      <AppIcon name="plus" />{{ words.add }}
    </button>
    <ul class="side-items">
      <li v-for="item in store.items" :key="item.profile.id">
        <button type="button" class="person" :data-persona-row="item.profile.id" @click="store.selected = item">
          <strong>{{ item.profile.name }}</strong>
          <span>{{ item.profile.role }}</span>
          <span class="quiet">{{ item.profile.id }}</span>
        </button>
      </li>
    </ul>
    <details v-if="store.problems.length">
      <summary>{{ words.problems }} ({{ store.problems.length }})</summary>
      <p v-for="name in store.problems" :key="name">{{ name }}</p>
    </details>
  </template>
</template>
<style scoped>
article,
.person {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}
h3,
p,
dl,
dd {
  margin: 0;
}
dd,
h3 {
  white-space: pre-wrap;
  user-select: text;
}
dd {
  margin-bottom: 10px;
}
dt,
.quiet {
  color: var(--muted);
  font-size: var(--text-s);
}
.person {
  width: 100%;
  text-align: left;
  background: transparent;
  color: inherit;
  border: 0;
  border-radius: var(--radius-m);
  padding: 8px;
  gap: 2px;
  white-space: normal;
}
.person:hover {
  background: var(--hover);
}
.text-button {
  justify-self: start;
}
</style>
