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
  <div v-if="store.inSidebar" class="studio-tabs" role="tablist" :aria-label="t.studio.notes.tabs" @keydown="keydown">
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
  <StudioNotesColumn v-if="store.inSidebar && store.sidebarTab === 'notes'" in-sidebar />
</template>

<style scoped>
.studio-tabs {
  display: flex;
  flex: none;
  gap: 2px;
  padding: 6px 8px;
  border-bottom: 1px solid var(--line);
}

.studio-tabs button {
  padding: 4px 10px;
  color: var(--muted);
  background: none;
  border: 0;
  border-radius: var(--radius-m);
  font: var(--text-m) var(--sans);
  cursor: pointer;
}

.studio-tabs button:hover {
  background: var(--hover);
}

.studio-tabs button[aria-selected='true'] {
  color: var(--text);
  background: var(--selected);
}
</style>
