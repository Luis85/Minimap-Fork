<script setup lang="ts">
/**
 * Die Modusleiste (design-studio/09): Durchsuchen, Elemente oder Bereich markieren (Tickets 13, 14).
 * Rechts „Neue Version verfügbar“, wenn die Datei während eines Entwurfs gespeichert wurde (design-studio/11).
 */
import { useMessages } from '../../composables/use-i18n'
import { useBrowserTabsStore, type BrowserMode } from '../../stores/browser-tabs'

const store = useBrowserTabsStore()
const t = useMessages()
const modes: BrowserMode[] = ['browse', 'elements', 'area']
</script>

<template>
  <div class="modebar">
    <div class="modes" role="group" :aria-label="t.browser.modes">
      <button
        v-for="mode in modes"
        :key="mode"
        type="button"
        :aria-pressed="store.mode === mode"
        :disabled="!store.active?.source"
        @click="store.setMode(mode)"
      >
        {{ t.browser.mode[mode] }}
      </button>
    </div>
    <div v-if="store.active?.newVersion" class="new-version" role="status">
      <span>{{ t.browser.newVersion }}</span>
      <button type="button" class="button" @click="store.reload()">{{ t.browser.reload }}</button>
    </div>
  </div>
</template>

<style scoped>
.modebar {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  min-height: 42px;
  padding: 5px 8px;
  background: var(--base);
  border-bottom: 1px solid var(--line);
}

.modes {
  display: flex;
  gap: 2px;
  padding: 2px;
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}

.modes button {
  min-height: 26px;
  padding: 0 10px;
  color: var(--muted);
  background: none;
  border: 0;
  border-radius: var(--radius-s);
  font-size: var(--text-m);
  white-space: nowrap;
  cursor: pointer;
}

.modes button:hover:not(:disabled) {
  color: var(--text);
}

.modes button:disabled {
  cursor: default;
}

.new-version {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  color: var(--amber);
  font-size: var(--text-m);
}

.modes button[aria-pressed='true'] {
  color: var(--text);
  background: var(--hover);
  font-weight: 600;
}
</style>
