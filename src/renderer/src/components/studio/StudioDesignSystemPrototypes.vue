<script setup lang="ts">
/**
 * Der Reiter „Prototypen (n)“ am Designsystem (design-systems/07, D25, wie im
 * Clickdummy): die verknüpften Prototypen nach Zustand sortiert, je Zeile
 * Name und Zustandswort, darunter die Session mit Statuswort. Ein Klick
 * öffnet den Prototyp. Steht in der Spalte neben der Musterseite oder als
 * Reiter der rechten Leiste. Oben „Auf alle übernehmen (n)“ mit Vorschau und
 * danach der Ergebniszeile, je Zeile „Übernehmen“ oder ohne Session „Neue
 * Session …“ (design-systems/09, D18, D27).
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { statusClass } from '../../sessions/status'
import { useStudioStore } from '../../stores/studio'
import { useStudioDesignSystemApplyStore } from '../../stores/studio-design-system-apply'
import { useStudioDesignSystemTabStore } from '../../stores/studio-design-system-tab'
import { offersApply, type ApplyDelivery } from '../../studio/design-system-apply'
import type { LinkedState } from '../../studio/design-system-tab'
import StudioDesignSystemApplyPreview from './StudioDesignSystemApplyPreview.vue'

const store = useStudioDesignSystemTabStore()
const apply = useStudioDesignSystemApplyStore()
const studio = useStudioStore()
const t = useMessages()
const words = computed(() => t.value.studio.designSystems)
const result = computed(() => (apply.result && apply.result.system === store.system?.id ? apply.result : undefined))

/** Das Wort der Zeile: der Stand des Auftrags, sonst wie der Prototyp zum Designsystem steht. */
function stateWord(state: LinkedState, delivery: ApplyDelivery | undefined): string {
  return delivery ? t.value.studio.handoff.state[delivery.state] : words.value.linkedState[state]
}

function openAll(): void {
  if (store.system) apply.openPreview(store.system.id, apply.applyAll)
}

function openOne(id: string): void {
  if (store.system) apply.openPreview(store.system.id, [id])
}
</script>

<template>
  <section class="ds-prototypes" :aria-label="words.column.prototypes(store.rows.length)" data-design-system-prototypes>
    <StudioDesignSystemApplyPreview v-if="apply.preview" />
    <div v-else-if="store.rows.length" class="apply-row">
      <button type="button" class="button" :disabled="!apply.applyAll.length" data-apply-all @click="openAll">
        {{ words.apply.applyAll(apply.applyAll.length) }}
      </button>
      <p v-if="result" class="result" role="status" data-apply-result>
        {{ words.apply.result(result.sent, result.waiting, result.skipped, result.failed) }}
      </p>
    </div>
    <p v-if="!store.rows.length" class="empty">{{ words.column.noneLinked }}</p>
    <ul v-else class="list">
      <li v-for="row in apply.rows" :key="row.id" class="item" data-linked-prototype :data-id="row.id">
        <button type="button" class="open" @click="studio.open(row.id)">
          <span class="name" :title="row.name">{{ row.name }}</span>
          <span
            class="state"
            :class="{ strong: offersApply(row.state, row.delivery) || row.delivery?.state === 'waiting' }"
            data-state
          >
            {{ stateWord(row.state, row.delivery) }}
          </span>
        </button>
        <span class="session" :class="statusClass(row.status)">
          <span v-if="row.hasSession" class="status-dot" aria-hidden="true"></span>
          <span class="session-title" :title="row.session">{{ row.session }}</span>
          <span v-if="row.statusWord" class="status-word">{{ row.statusWord }}</span>
          <button
            v-if="offersApply(row.state, row.delivery) && row.hasSession"
            type="button"
            class="button quiet row-action"
            data-row-apply
            @click="openOne(row.id)"
          >
            {{ words.apply.apply }}
          </button>
          <button
            v-else-if="offersApply(row.state, row.delivery)"
            type="button"
            class="button quiet row-action"
            data-row-new-session
            @click="apply.newSession(row.id)"
          >
            {{ t.studio.menu.newSession }}
          </button>
        </span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.ds-prototypes {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.ds-prototypes.in-sidebar {
  flex: 1;
}

.apply-row {
  display: grid;
  gap: 6px;
  padding: 8px;
}

.result {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
  text-align: center;
}

.row-action {
  flex: none;
  margin-left: auto;
}

.empty {
  margin: 0;
  padding: 16px;
  color: var(--muted);
  text-align: center;
}

.list {
  display: grid;
  flex: 1;
  align-content: start;
  gap: 2px;
  min-height: 0;
  margin: 0;
  padding: 8px;
  overflow: auto;
  list-style: none;
}

.item {
  display: grid;
  gap: 1px;
  padding: 6px 8px;
  border-radius: var(--radius-s);
}

.item:hover {
  background: var(--hover);
}

.open {
  display: flex;
  gap: 8px;
  align-items: baseline;
  min-width: 0;
  padding: 0;
  color: inherit;
  font: inherit;
  text-align: left;
  background: none;
  border: 0;
  cursor: pointer;
}

.open:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.state {
  flex: none;
  color: var(--muted);
  font-size: var(--text-s);
}

.state.strong {
  color: var(--text);
  font-weight: 600;
}

.session {
  display: flex;
  gap: 6px;
  align-items: center;
  min-width: 0;
  min-height: 24px;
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
