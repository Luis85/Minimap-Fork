<script setup lang="ts">
/**
 * Abschnitt „Workflow“ (app-rahmen/83, Entscheidung 5): Basisordner und Spalten des Boards dieses Ordners als Zeilen.
 * Der Editor der Spalten, der Zuordnung und der Vorlagen ist groß; im Clickdummy öffnet „Bearbeiten“ noch den echten
 * Dialog „Workflow konfigurieren“. Wie er auf der Seite steht, ist offen (Plan, „Offen“).
 */
import { computed } from 'vue'
import { useSettingsLinks } from '@src/renderer/src/composables/use-settings-links'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import SettingsRow from './SettingsRow.vue'
import { words } from './texte'

const w = computed(() => words())
const board = useWorkflowStateStore()
const links = useSettingsLinks()
const config = computed(() => board.config)
/** Die Tracker-Status, die in der Spalte stehen (`mapping`). */
const statusesOf = (column: string): string =>
  Object.entries(config.value?.mapping ?? {})
    .filter(([, id]) => id === column)
    .map(([status]) => status)
    .join(', ')
</script>

<template>
  <template v-if="config">
    <SettingsRow :label="w.workflowBase" setting="base" group>
      <code>{{ config.root }}</code>
    </SettingsRow>
    <h2 data-setting="columns" class="with-action">
      {{ w.workflowColumns }}
      <button type="button" class="button quiet" aria-haspopup="dialog" @click="links.workflow()">{{ w.edit }}</button>
    </h2>
    <SettingsRow
      v-for="column in config.columns"
      :key="column.id"
      :label="column.title"
      :setting="`column-${column.id}`"
      group
    >
      <span class="state">{{ statusesOf(column.id) }}</span>
    </SettingsRow>
  </template>
</template>
