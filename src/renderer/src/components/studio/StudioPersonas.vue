<script setup lang="ts">
import { computed, watch } from 'vue'
import { fileReasonText } from '../../../../shared/file-problem'
import { useMessages } from '../../composables/use-i18n'
import { usePersonasStore } from '../../stores/personas'
import { useEnvironmentStore } from '../../stores/environment'
import AppIcon from '../ui/AppIcon.vue'

import { useResearchPoolStore } from '../../stores/research-pool'
defineEmits<{ notes: [id: string, create: boolean] }>()
const pool = useResearchPoolStore()
const store = usePersonasStore()
const env = useEnvironmentStore()
const t = useMessages()
const words = computed(() => t.value.studio.personas)
const common = computed(() => t.value.studio.pool)
const noteCount = computed(() => {
  const id = store.selected?.profile.id
  return id ? pool.notes.filter((n) => n.personaIds?.includes(id)).length : 0
})
const fields = ['name', 'role', 'goal', 'conditions'] as const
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
  <form v-if="store.draft" @submit.prevent="store.save()" @keydown.esc.stop.prevent="store.cancel()">
    <label v-for="field in fields" :key="field">
      {{ words[field] }}
      <input
        v-if="field === 'name' || field === 'role'"
        v-model="store.draft[field]"
        :data-persona-name="field === 'name' ? '' : undefined"
        :data-persona-role="field === 'role' ? '' : undefined"
        required
        maxlength="4000"
        :disabled="store.pending"
      />
      <textarea
        v-else
        v-model="store.draft[field]"
        :data-persona-goal="field === 'goal' ? '' : undefined"
        :data-persona-conditions="field === 'conditions' ? '' : undefined"
        rows="3"
        required
        maxlength="4000"
        :disabled="store.pending"
      />
    </label>
    <p class="quiet">{{ words.shared }}</p>
    <div class="actions">
      <button type="submit" class="button primary" :disabled="!store.canSave" data-persona-save>
        {{ store.pending ? common.saving : common.save }}
      </button>
      <button type="button" class="button" :disabled="store.pending" data-persona-cancel @click="store.cancel()">
        {{ common.cancel }}
      </button>
    </div>
  </form>
  <article v-else-if="store.selected">
    <button class="text-button" type="button" data-persona-list @click="store.selected = undefined">
      {{ common.list }}
    </button>
    <h3>{{ store.selected.profile.name }}</h3>
    <span class="quiet">{{ common.identifier }} {{ store.selected.profile.id }}</span>
    <dl>
      <template v-for="field in fields.slice(1)" :key="field">
        <dt>{{ words[field] }}</dt>
        <dd>{{ store.selected.profile[field] }}</dd>
      </template>
    </dl>
    <button class="button" type="button" data-persona-edit @click="store.edit()">{{ words.edit }}</button>
    <button
      type="button"
      class="button"
      data-persona-add-note
      :disabled="pool.pending || !!pool.error"
      @click="$emit('notes', store.selected.profile.id, true)"
    >
      {{ common.add }}
    </button>
    <button
      type="button"
      class="text-button"
      data-persona-notes
      :disabled="pool.pending || !!pool.error"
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
form,
label,
article,
.person {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}
form {
  gap: 12px;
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
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
</style>
