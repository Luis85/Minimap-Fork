<script setup lang="ts">
import { computed, nextTick, ref, onMounted, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useResearchPoolStore } from '../../stores/research-pool'
import ResearchAssignments from './ResearchAssignments.vue'
import StudioPersonas from './StudioPersonas.vue'
import { usePersonasStore } from '../../stores/personas'
import ResearchNoteList from './ResearchNoteList.vue'
import AppIcon from '../ui/AppIcon.vue'

defineEmits<{ back: [] }>()
const pool = useResearchPoolStore()
const personas = usePersonasStore()
const showPersonas = ref(false)
const t = useMessages()
const words = computed(() => t.value.studio.pool)
const back = useTemplateRef('back')
const kind = useTemplateRef('kind')

const detail = useTemplateRef('detail')
const content = useTemplateRef('content')

onMounted(() => back.value?.focus())
watch(
  () => pool.selected,
  (note, previous) => {
    if (note && note.id !== previous?.id) detail.value?.focus()
    else if (!note && previous)
      content.value?.querySelector<HTMLElement>(`[data-research-note="${previous.id}"]`)?.focus()
  },
  { flush: 'post' }
)

watch(
  () => pool.notes.length,
  (n, old) => {
    if (n && !old && !personas.pending && !showPersonas.value) void personas.load()
  },
  { immediate: true }
)

function openNotes(id: string, create: boolean) {
  showPersonas.value = false
  pool.filter = id
  pool.selected = undefined
  if (create) start()
}
function start(): void {
  pool.draft = { kind: 'interview', source: '', text: '' }
  if (pool.filter !== 'all' && pool.filter !== 'unassigned') pool.draft.personaId = pool.filter
  void nextTick(() => kind.value?.focus())
}

async function cancel(): Promise<void> {
  pool.draft = undefined
  if (pool.error) await pool.show()
  await nextTick()
  content.value?.querySelector<HTMLElement>('[data-research-new]')?.focus()
}
</script>

<template>
  <section class="research" :aria-label="words.heading">
    <header>
      <button
        ref="back"
        class="icon-button"
        type="button"
        :disabled="(!!pool.draft && pool.pending) || (showPersonas && personas.pending)"
        :aria-label="words.back"
        :title="words.back"
        data-research-back
        @click="$emit('back')"
      >
        <AppIcon name="back" />
      </button>
      <h2>{{ showPersonas ? t.studio.personas.heading : words.heading }}</h2>
      <button
        v-if="!pool.draft"
        class="button"
        type="button"
        data-persona-open
        :disabled="showPersonas && personas.pending"
        @click="showPersonas = !showPersonas"
      >
        {{ showPersonas ? words.heading : t.studio.personas.heading }}
      </button>
    </header>
    <div ref="content" class="content">
      <StudioPersonas v-if="showPersonas" @notes="openNotes" />
      <form v-else-if="pool.draft" @submit.prevent="pool.save()" @keydown.esc.stop.prevent="!pool.pending && cancel()">
        <label
          >{{ words.kind }}
          <select ref="kind" v-model="pool.draft.kind" data-research-kind :disabled="pool.pending">
            <option v-for="(label, value) in words.kinds" :key="value" :value="value">{{ label }}</option>
          </select>
        </label>
        <label
          >{{ words.source }}
          <input v-model="pool.draft.source" type="text" data-research-source required :disabled="pool.pending" />
        </label>
        <label
          >{{ words.text }}
          <textarea v-model="pool.draft.text" data-research-text rows="6" required :disabled="pool.pending" />
        </label>
        <span v-if="pool.draft.personaId"
          >{{ words.filter }} ·
          {{ personas.items.find((item) => item.profile.id === pool.draft?.personaId)?.profile.name }}</span
        >
        <p class="quiet">{{ words.local }}</p>
        <p v-if="pool.error" role="alert" data-research-error>
          <strong>{{ words.writeError }}</strong> {{ words.error[pool.error] }}
        </p>
        <div class="actions">
          <button type="submit" class="button primary" :disabled="!pool.canSave" data-research-save>
            {{ pool.pending ? words.saving : words.save }}
          </button>
          <button type="button" class="button" :disabled="pool.pending" data-research-cancel @click="cancel">
            {{ words.cancel }}
          </button>
        </div>
      </form>
      <article v-else-if="pool.selected" :data-research-detail="pool.selected.id">
        <button
          ref="detail"
          class="text-button"
          type="button"
          data-research-list
          :disabled="pool.pending"
          @click="pool.selected = undefined"
        >
          {{ words.list }}
        </button>
        <span class="quiet">{{ words.kinds[pool.selected.kind] }}</span>
        <h3>{{ pool.selected.source }}</h3>
        <p>{{ pool.selected.text }}</p>
        <small class="quiet">{{ words.identifier }} {{ pool.selected.id }}</small>
        <ResearchAssignments :ids="pool.selected.personaIds ?? []" />
      </article>
      <ResearchNoteList v-else @start="start" />
    </div>
  </section>
</template>

<style scoped>
.research {
  font-size: var(--text-m);
}
header,
.actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
header {
  flex-wrap: wrap;
  padding: 0 12px 6px;
}
.actions {
  flex-wrap: wrap;
  justify-content: space-between;
}
h2,
h3,
p {
  margin: 0;
  font-size: inherit;
}
.content,
form,
label,
article {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}
.content {
  padding: 8px 16px 16px;
  overflow: auto;
  overflow-wrap: anywhere;
  line-height: 1.45;
}
label,
article {
  gap: 4px;
}
input,
textarea,
select {
  min-width: 0;
  max-width: 100%;
}
.quiet {
  font-size: var(--text-s);
  color: var(--muted);
}
.text-button {
  justify-self: start;
  margin-bottom: 12px;
}
article p,
article h3 {
  user-select: text;
  white-space: pre-wrap;
}
article p {
  margin: 8px 0 16px;
  line-height: 1.6;
}
article small {
  border-top: 1px solid var(--line);
  padding-top: 8px;
  user-select: text;
}
</style>
