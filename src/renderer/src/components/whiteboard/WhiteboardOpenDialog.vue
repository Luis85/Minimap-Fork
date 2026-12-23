<script setup lang="ts">
/** „Whiteboard öffnen“ (app-whiteboards/06): die gespeicherten Whiteboards des Ordners, mit Suche. */
import { computed, ref } from 'vue'
import type { ListedWhiteboard, UnreadableWhiteboard } from '../../../../shared/whiteboard/saved'
import { useMessages } from '../../composables/use-i18n'
import { whiteboardReasonText } from '../../whiteboard/file-texts'
import AppIcon from '../ui/AppIcon.vue'
import ModalDialog from '../ui/ModalDialog.vue'

/** So viele Zeilen zeigt der Dialog höchstens; die Suche findet auch die übrigen. */
const MAX_ROWS = 1_000

const props = defineProps<{ files: readonly ListedWhiteboard[]; unreadable: readonly UnreadableWhiteboard[] }>()
const emit = defineEmits<{ open: [file: ListedWhiteboard]; close: [] }>()

const t = useMessages()
const query = ref('')
/** Fremde Canvas-Dateien gehören nicht in die Liste; ein Whiteboard, das sich nicht lesen lässt, mit seinem Grund. */
const rows = computed(() => {
  const words = query.value.trim().toLowerCase()
  return [...props.files, ...props.unreadable.filter(({ reason }) => reason !== 'not-a-whiteboard')]
    .filter(({ name }) => name.toLowerCase().includes(words))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, MAX_ROWS)
})
</script>

<template>
  <ModalDialog
    class="modal-dialog form-dialog whiteboard-open"
    aria-labelledby="whiteboard-open-title"
    return-focus
    @close="emit('close')"
  >
    <header class="dialog-heading">
      <h1 id="whiteboard-open-title">{{ t.whiteboard.open }}</h1>
      <button
        type="button"
        class="button quiet close"
        :aria-label="t.sessionDialogs.closeDialog"
        @click="emit('close')"
      >
        <AppIcon name="close" />
      </button>
    </header>
    <div class="content">
      <input
        v-model="query"
        type="search"
        :aria-label="t.whiteboard.search"
        :placeholder="t.whiteboard.search"
        autofocus
      />
      <ul v-if="rows.length > 0">
        <li v-for="file in rows" :key="file.path">
          <div v-if="'reason' in file" class="file unreadable">
            <span class="name" :title="file.path">{{ file.name }}</span>
            <span class="kind">{{ whiteboardReasonText(file.reason, t) }}</span>
          </div>
          <button v-else type="button" class="file" @click="emit('open', file)">
            <span class="name" :title="file.path">{{ file.name }}</span>
            <span class="kind">{{ file.page ? t.whiteboard.page : t.whiteboard.board }}</span>
          </button>
        </li>
      </ul>
      <p v-else class="none">{{ t.whiteboard.none }}</p>
    </div>
  </ModalDialog>
</template>

<style scoped>
.whiteboard-open {
  width: min(460px, calc(100vw - 24px));
}

.content {
  display: grid;
  gap: 10px;
  padding: 14px 16px 16px;
}

input {
  width: 100%;
}

ul {
  height: 260px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.file {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 34px;
  padding: 4px 8px;
  color: inherit;
  font: inherit;
  text-align: start;
  background: none;
  border: 0;
  border-radius: var(--radius-s);
  cursor: pointer;
}

.file.unreadable {
  box-sizing: border-box;
  cursor: default;
}

button.file:hover {
  background: var(--selected);
}

.file:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.kind,
.none {
  color: var(--muted);
  font-size: var(--text-s);
}

.kind {
  flex: none;
}

.none {
  height: 260px;
  margin: 0;
}
</style>
