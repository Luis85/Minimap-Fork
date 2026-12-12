<script setup lang="ts">
/**
 * Die Spalte „Rückmeldungen (n)“ (design-studio/15, Q11, N6, Clickdummy C10):
 * Filter Seite/Prototyp, Offen/Erledigt und Suche, die Liste mit Häkchen für
 * den Auftrag, Dateien, die ausfallen, mit „Im Editor öffnen“, und der Editor,
 * solange ein Entwurf offen ist. In der rechten Leiste (`inSidebar`) ohne Kopf:
 * Dort trägt der Reiter die Zahl.
 */
import { computed } from 'vue'
import { childEntry, ROOT_ENTRY } from '../../../../shared/brands'
import { useMessages } from '../../composables/use-i18n'
import { useOpenFile } from '../../composables/use-open-file'
import { useStudioNotesStore } from '../../stores/studio-notes'
import AppIcon from '../ui/AppIcon.vue'
import StudioNoteEditor from './StudioNoteEditor.vue'
import StudioNoteRow from './StudioNoteRow.vue'
import StudioNotesFilter from './StudioNotesFilter.vue'

const props = withDefaults(defineProps<{ inSidebar?: boolean }>(), { inSidebar: false })
const store = useStudioNotesStore()
const t = useMessages()
const openFile = useOpenFile()

const words = computed(() => t.value.studio.notes)
/** Eine Zeile je Rückmeldung; eine Datei ohne lesbare ID bekommt keine Nummer und kein Häkchen. */
const rows = computed(() =>
  store.visible.map((note) => {
    const id = note.id ?? ''
    return {
      key: note.id ?? note.file,
      id,
      note,
      no: store.numbers.get(id) ?? '–',
      checked: store.checked.includes(id),
      saved: store.saved === id,
      replaced: store.replaced.has(id)
    }
  })
)
const filtered = computed(() => store.filter.query.trim() !== '' || store.filter.status !== 'active')
const problemWords = computed<Record<string, string>>(() => t.value.studio.problem)

function openProblem(file: string): void {
  const entry = childEntry(ROOT_ENTRY, '.minimap', 'studio', 'notes', file)
  if (entry) void openFile(entry)
}
</script>

<template>
  <section class="notes-column" :class="{ 'in-sidebar': props.inSidebar }" :aria-label="words.heading(store.count)">
    <div v-if="!props.inSidebar" class="column-head">
      <h2>{{ words.heading(store.count) }}</h2>
      <button
        type="button"
        class="icon-button"
        :aria-label="words.close"
        :title="words.close"
        @click="store.columnClosed = true"
      >
        <AppIcon name="close" />
      </button>
    </div>
    <StudioNoteEditor v-if="store.draftNote" :key="store.draftNote.id" />
    <template v-else>
      <StudioNotesFilter />
      <ul v-if="store.problems.length" class="problems">
        <li v-for="problem in store.problems" :key="problem.file" data-note-problem-file>
          <span class="file">{{ problem.file }}</span>
          <span class="word">{{ problemWords[problem.reason] }}</span>
          <button type="button" class="text-button action" @click="openProblem(problem.file)">
            {{ words.openInEditor }}
          </button>
        </li>
      </ul>
      <ul v-if="rows.length" class="note-list">
        <StudioNoteRow
          v-for="row in rows"
          :key="row.key"
          :note="row.note"
          :no="row.no"
          :checked="row.checked"
          :current="false"
          :saved="row.saved"
          :replaced="row.replaced"
          @open="store.edit(row.id)"
          @toggle="store.toggle(row.id)"
          @restore-mine="store.restoreMine(row.id)"
        />
      </ul>
      <div v-else class="empty">{{ filtered ? words.noMatch : words.empty }}</div>
      <div class="foot">
        <span class="selected" aria-live="polite">{{ words.selected(store.selection.length) }}</span>
      </div>
    </template>
  </section>
</template>

<style scoped>
.notes-column {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  height: 100%;
  background: var(--sidebar);
  border-left: 1px solid var(--line);
}

.notes-column.in-sidebar {
  flex: 1;
  border-left: 0;
}

.column-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
}

.column-head h2 {
  margin: 0;
  font-size: var(--text-base);
}

.problems {
  display: grid;
  gap: 4px;
  margin: 0;
  padding: 0 10px 8px;
  list-style: none;
  font-size: var(--text-s);
}

.problems li {
  display: flex;
  flex-wrap: wrap;
  gap: 0 8px;
}

.problems .file {
  font-family: var(--mono);
  overflow-wrap: anywhere;
}

.problems .word {
  color: var(--text);
  font-weight: 600;
}

.note-list {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: 0 8px 8px;
  overflow: auto;
  list-style: none;
}

.empty {
  display: grid;
  flex: 1;
  place-items: center;
  padding: 24px;
  color: var(--muted);
  font-size: var(--text-m);
  text-align: center;
}

.foot {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-top: 1px solid var(--line);
}

.selected {
  flex: 1;
  color: var(--muted);
  font-size: var(--text-s);
}

.action {
  color: var(--accent);
}
</style>
