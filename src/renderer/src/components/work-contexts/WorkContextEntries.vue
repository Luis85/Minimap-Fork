<script setup lang="ts">
/**
 * Die Einträge eines Arbeitsstands im Editor (M15, Ticket 53): je Abschnitt seine Einträge als
 * Textfelder, darunter „Eintrag hinzufügen“ und die gesicherten Entwürfe anderer Fenster. Jede
 * Eingabe geht in den Entwurf (`work-context-drafts.ts`), auf der Revision `revision`. Seit Ticket 54
 * kommen die Abschnitte in der Folge der Struktur, auch leere, je mit eigenem „Eintrag hinzufügen“.
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useWorkContextDraftsStore } from '../../stores/work-context-drafts'
import { formatWhen } from '../../util/format'
import { DEFAULT_SECTION, otherDrafts, type EditorSection } from '../../work-contexts/editor'
import { ENTRY_LIMITS } from '../../../../shared/work-contexts/entries'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{ id: string; revision: number; sections: EditorSection[] }>()

const t = useMessages()
const drafts = useWorkContextDraftsStore()
const text = computed(() => t.value.workContexts.editor)
const others = computed(() => otherDrafts(drafts.storedDrafts[props.id] ?? [], drafts.drafts[props.id]?.id))

function edit(entry: string, event: Event): void {
  const value = (event.target as HTMLTextAreaElement).value
  drafts.change(props.id, props.revision, { kind: 'edit', id: entry, text: value })
}
function remove(entry: string): void {
  drafts.change(props.id, props.revision, { kind: 'remove', id: entry })
}
function add(section: string = DEFAULT_SECTION): void {
  const entry = { id: crypto.randomUUID(), section, text: '' }
  drafts.change(props.id, props.revision, { kind: 'add', entry })
}
const sectionName = (key: string): string => text.value.sections[key] ?? key
const nameOf = (section: EditorSection): string => section.name ?? sectionName(section.key)
const words = computed(() => t.value.workContextStructure.structure)
</script>

<template>
  <p v-if="!sections.length" class="notice">{{ text.noEntries }}</p>
  <section v-for="section in sections" :key="section.key" class="section">
    <h2>{{ nameOf(section) }}</h2>
    <p v-if="!section.entries.length" class="notice">{{ words.noEntry }}</p>
    <div v-for="(entry, index) in section.entries" :key="entry.id" class="entry" :class="{ changed: entry.changed }">
      <textarea
        :value="entry.text"
        rows="3"
        :maxlength="ENTRY_LIMITS.text"
        :aria-label="text.entry(nameOf(section), index + 1)"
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
    <button
      type="button"
      class="button small add"
      :aria-label="words.addEntry(nameOf(section))"
      @click="add(section.key)"
    >
      {{ text.addEntry }}
    </button>
  </section>
  <button v-if="!sections.length" type="button" class="button add" @click="add()">{{ text.addEntry }}</button>
  <section v-if="others.length" class="section others">
    <h2>{{ text.otherDrafts }}</h2>
    <ul>
      <li v-for="other in others" :key="other.id">
        <span>{{ text.draftFrom(formatWhen(other.saved)) }}</span>
        <button type="button" class="button small" @click="drafts.adopt(id, other.id)">{{ text.adopt }}</button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.section {
  display: grid;
  gap: 8px;
}

.section h2 {
  margin: 0;
  font-size: var(--text-l);
}

.entry {
  display: flex;
  gap: 6px;
  align-items: flex-start;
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

.others ul {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.others li {
  display: flex;
  gap: 10px;
  align-items: center;
}
</style>
