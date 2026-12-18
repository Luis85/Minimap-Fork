<script setup lang="ts">
/**
 * Ein Abschnitt im Inhalt des Editors (M15, Ticket 53, 54; Clickdummy `content`): Kopf mit Namen
 * und Stift. Lesbar steht der Text da, die offenen Aufgaben mit Kästchen und Priorität; zum
 * Bearbeiten je Eintrag ein Textfeld, „Eintrag hinzufügen“ und Entfernen. Jede Eingabe geht in den
 * Entwurf (`work-context-drafts.ts`). Seit Ticket 61 steht über einem Eintrag, wenn seine heutige
 * Fassung ein Agent angab oder Minimap erfasste; eine Angabe des Agenten gilt nie als geprüfte Messung.
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorkContextDraftsStore } from '../../stores/work-context-drafts'
import { useWorkContextSuggestionsStore } from '../../stores/work-context-suggestions'
import type { EditorSection } from '../../work-contexts/editor'
import { ENTRY_LIMITS } from '../../../../shared/work-contexts/entries'
import { originOf } from '../../../../shared/work-contexts/suggestions'
import AppIcon from '../ui/AppIcon.vue'
import WorkContextTasks from './WorkContextTasks.vue'

const props = defineProps<{ id: string; revision: number; section: EditorSection; name: string; editing: boolean }>()
const emit = defineEmits<{ toggle: [] }>()

const t = useMessages()
const drafts = useWorkContextDraftsStore()
const suggestions = useWorkContextSuggestionsStore()
const text = computed(() => t.value.workContexts.editor)
const words = computed(() => t.value.workContextStructure.structure)
const headingId = computed(() => `section-${props.id}-${props.section.key}`)
/** Die offenen Aufgaben zeigt der lesbare Abschnitt als Liste zum Abhaken. */
const tasks = computed(() => props.section.key === 'open-tasks' && !props.editing)

function edit(entry: string, event: Event): void {
  const value = (event.target as HTMLTextAreaElement).value
  drafts.change(props.id, props.revision, { kind: 'edit', id: entry, text: value })
}
function remove(entry: string): void {
  drafts.change(props.id, props.revision, { kind: 'remove', id: entry })
}
function add(): void {
  const entry = { id: crypto.randomUUID(), section: props.section.key, text: '' }
  drafts.change(props.id, props.revision, { kind: 'add', entry })
}
/** Herkunft der heutigen Fassung als Wort; leer, wenn der Nutzer sie schrieb. */
function originLabel(entry: string): string {
  const origin = originOf(suggestions.contributions[props.id]?.origins ?? [], entry)
  const labels = t.value.workContextSuggestions
  if (!origin) return ''
  return origin.origin === 'agent' ? labels.origins.agent(origin.author ?? labels.agent) : labels.origins.system
}
/** Das Feld nennt die Herkunft als Beschreibung, wenn es eine gibt. */
const describedBy = (entry: string): string | undefined => (originLabel(entry) ? `origin-${entry}` : undefined)
</script>

<template>
  <section class="section" :aria-labelledby="headingId">
    <div class="head">
      <h2 :id="headingId">{{ name }}</h2>
      <button
        type="button"
        class="icon-button square"
        :aria-pressed="editing"
        :aria-label="text.editSection(name)"
        :title="text.editSection(name)"
        @click="emit('toggle')"
      >
        <AppIcon name="rename" />
      </button>
    </div>
    <WorkContextTasks v-if="tasks" :id="id" />
    <template v-else-if="!editing">
      <p v-if="!section.entries.length" class="notice">{{ words.noEntry }}</p>
      <div v-for="entry in section.entries" :key="entry.id" class="read">
        <small v-if="originLabel(entry.id)" class="origin">{{ originLabel(entry.id) }}</small>
        <p>{{ entry.text }}</p>
      </div>
    </template>
    <template v-else>
      <p v-if="!section.entries.length" class="notice">{{ words.noEntry }}</p>
      <div v-for="(entry, index) in section.entries" :key="entry.id" class="entry" :class="{ changed: entry.changed }">
        <small v-if="originLabel(entry.id)" :id="`origin-${entry.id}`" class="origin">{{
          originLabel(entry.id)
        }}</small>
        <textarea
          :value="entry.text"
          rows="3"
          :maxlength="ENTRY_LIMITS.text"
          :aria-label="text.entry(name, index + 1)"
          :aria-describedby="describedBy(entry.id)"
          @input="edit(entry.id, $event)"
        />
        <button
          type="button"
          class="icon-button square"
          :aria-label="text.removeEntry"
          :title="text.removeEntry"
          @click="remove(entry.id)"
        >
          <AppIcon name="close" />
        </button>
      </div>
      <button type="button" class="button small add" :aria-label="words.addEntry(name)" @click="add">
        {{ text.addEntry }}
      </button>
    </template>
  </section>
</template>

<style scoped>
.section {
  display: grid;
  gap: 8px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
}

.head {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}

.head h2 {
  margin: 0;
  font-size: var(--text-l);
}

.head [aria-pressed='true'] {
  color: var(--text);
  background: var(--selected);
}

.read p {
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.notice {
  margin: 0;
}

.entry {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: flex-start;
}

/* Herkunft der heutigen Fassung: eine eigene Zeile über dem Text. */
.origin {
  flex-basis: 100%;
  color: var(--muted);
  font-size: var(--text-s);
}

.read .origin {
  display: block;
}

.entry textarea {
  flex: 1;
  min-width: 0;
  resize: vertical;
}

/* Im Entwurf geändert: ein Strich am Rand, das Wort steht oben im Zustand. */
.entry.changed textarea {
  border-inline-start: 3px solid var(--line-accent);
}

.add {
  justify-self: start;
}
</style>
