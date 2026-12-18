<script setup lang="ts">
/**
 * Spalte neben der Seite (N6, D25): am Designsystem die Reiter „Rückmeldungen (n)“ und „Prototypen (n)“;
 * „Prototypen“ listet die verknüpften Prototypen mit Session und Zustandswort und bietet „Auf alle übernehmen (n)“
 * (D18). Am Prototyp nur die Rückmeldungen (wie StudioNotesColumn, hier vereinfacht).
 */
import { computed } from 'vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import { sessionStatusWord, statusClass } from '@src/renderer/src/sessions/status'
import { useModel, type FakePrototype } from './model'

const props = withDefaults(defineProps<{ tabs?: boolean }>(), { tabs: true })

const { model, t } = useModel()
const app = useMessages()
const s = model.state
const system = computed(() => model.system(s.active))
const prototype = computed(() => model.prototype(s.active))
const linked = computed(() => (system.value ? model.linked(system.value.id) : []))
const changed = computed(() => linked.value.filter((p) => p.state === 'changed').length)
const notes = computed(() =>
  system.value
    ? system.value.notes
    : Array.from({ length: prototype.value?.openNotes ?? 0 }, (_, i) => ['Abstand über der Tabelle', 'Knopf zu klein', 'Text kürzen'][i % 3] ?? '')
)
const tab = computed(() => (system.value ? s.column : 'notes'))

function word(p: FakePrototype): string {
  return {
    current: t.rowState.current,
    changed: t.rowState.changed,
    waiting: t.rowState.waiting,
    sent: t.rowState.sent,
    'no-session': t.rowState.noSession,
    'tokens-waiting': t.rowState.tokensWaiting
  }[p.state]
}
</script>

<template>
  <div class="ds-column">
    <div v-if="system && props.tabs" class="tabs-row">
      <div class="segmented" role="tablist" :aria-label="t.column.tabs">
        <button type="button" role="tab" :aria-selected="tab === 'notes'" @click="s.column = 'notes'">
          {{ t.column.notes(notes.length) }}
        </button>
        <button type="button" role="tab" :aria-selected="tab === 'prototypes'" @click="s.column = 'prototypes'">
          {{ t.column.prototypes(linked.length) }}
        </button>
      </div>
    </div>
    <h3 v-else-if="props.tabs" class="column-heading">{{ app.studio.notes.heading(notes.length) }}</h3>

    <template v-if="tab === 'prototypes'">
      <div class="apply-row">
        <button type="button" class="button" :disabled="!changed" @click="system && model.applyAll(system.id)">
          {{ t.column.applyAll(changed) }}
        </button>
      </div>
      <p v-if="!linked.length" class="empty">{{ t.column.noneLinked }}</p>
      <ul class="list">
        <li v-for="p in linked" :key="p.id" class="item" tabindex="0" @click="model.open(p.id)" @keydown.enter="model.open(p.id)">
          <span class="name">{{ p.name }}</span>
          <span class="state" :class="{ accent: p.state === 'changed' }">{{ word(p) }}</span>
          <span class="session" :class="statusClass(p.session?.status)">
            <span v-if="p.session" class="status-dot" aria-hidden="true"></span>
            <span class="session-title">{{ p.session?.title ?? app.studio.noSession }}</span>
            <span v-if="p.session" class="status-word">{{ sessionStatusWord(p.session.status) }}</span>
          </span>
        </li>
      </ul>
    </template>
    <template v-else>
      <p v-if="!notes.length" class="empty">{{ app.studio.notes.empty }}</p>
      <ul class="list">
        <li v-for="(note, i) in notes" :key="i" class="item note">
          <span class="number">{{ i + 1 }}</span>
          <span class="name">{{ note }}</span>
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.ds-column {
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--sidebar);
}

.tabs-row {
  flex: none;
  padding: 6px 8px;
  border-bottom: 1px solid var(--line);
}

.tabs-row .segmented {
  display: flex;
}

.tabs-row .segmented button {
  flex: 1;
  min-width: 0;
}

.column-heading {
  margin: 0;
  padding: 10px 12px;
  font-size: var(--text-m);
  border-bottom: 1px solid var(--line);
}

.apply-row {
  display: flex;
  padding: 8px;
}

.apply-row .button {
  flex: 1;
}

.empty {
  margin: 0;
  padding: 16px;
  color: var(--muted);
  text-align: center;
}

.list {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0 8px 12px;
  overflow: auto;
  list-style: none;
}

.item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1px 8px;
  padding: 6px 8px;
  border-radius: var(--radius-s);
  cursor: pointer;
}

.item:hover {
  background: var(--hover);
}

.item:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.item.note {
  grid-template-columns: auto minmax(0, 1fr);
  cursor: default;
}

.number {
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.name {
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note .name {
  font-weight: 400;
}

.state {
  color: var(--muted);
  font-size: var(--text-s);
  white-space: nowrap;
}

.state.accent {
  color: var(--accent);
}

.session {
  grid-column: 1 / -1;
  display: flex;
  gap: 6px;
  align-items: center;
  min-width: 0;
  color: var(--muted);
  font-size: var(--text-s);
}

.session-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status-word {
  flex: none;
}
</style>
