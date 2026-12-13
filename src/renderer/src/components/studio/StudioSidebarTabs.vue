<script setup lang="ts">
/**
 * Reicht der Platz nicht für Seite, Spalte und Chat, teilen sich Chat und
 * Rückmeldungen die rechte Leiste (design-studio/15, N6): Reiter „Chat“ und
 * „Rückmeldungen (n)“. Die Seite wird so nie verdeckt. Pfeiltasten wechseln.
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useStudioNotesStore } from '../../stores/studio-notes'
import StudioNotesColumn from './StudioNotesColumn.vue'

const store = useStudioNotesStore()
const t = useMessages()
const tabs = computed(() => [
  { key: 'chat' as const, label: t.value.studio.notes.chat },
  { key: 'notes' as const, label: t.value.studio.notes.heading(store.count) }
])

function keydown(event: KeyboardEvent): void {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  store.sidebarTab = store.sidebarTab === 'chat' ? 'notes' : 'chat'
  const next = (event.currentTarget as HTMLElement).querySelector<HTMLElement>(`[data-tab="${store.sidebarTab}"]`)
  next?.focus()
}
</script>

<template>
  <div v-if="store.inSidebar" class="studio-tabs-row">
    <div class="studio-tabs" role="tablist" :aria-label="t.studio.notes.tabs" @keydown="keydown">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        role="tab"
        :data-tab="tab.key"
        :aria-selected="store.sidebarTab === tab.key"
        :tabindex="store.sidebarTab === tab.key ? 0 : -1"
        @click="store.sidebarTab = tab.key"
      >
        {{ tab.label }}
      </button>
    </div>
  </div>
  <StudioNotesColumn v-if="store.inSidebar && store.sidebarTab === 'notes'" in-sidebar />
</template>

<style scoped>
/* Zwei gleich breite Reiter wie der Umschalter der linken Leiste (Clickdummy `.right-tabs .switch`). */
.studio-tabs-row {
  flex: none;
  padding: 6px 8px;
  border-bottom: 1px solid var(--line);
}

.studio-tabs {
  display: flex;
  gap: 2px;
  padding: 2px;
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.studio-tabs button {
  flex: 1;
  min-width: 0;
  min-height: 26px;
  padding: 0 6px;
  overflow: hidden;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
  background: none;
  border: 0;
  border-radius: 5px;
  font: var(--text-m) var(--sans);
  cursor: pointer;
}

.studio-tabs button:hover {
  color: var(--text);
}

.studio-tabs button[aria-selected='true'] {
  color: var(--text);
  background: var(--hover);
  font-weight: 600;
}
</style>
