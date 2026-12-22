<script setup lang="ts">
/**
 * Welche Komponente einen Abschnitt der Seite Einstellungen zeigt (app-rahmen/84): je Abschnitt des Registers
 * (`settings/settings-sections.ts`) genau eine Zeile. Jede Komponente lädt erst, wenn ihr Abschnitt zu sehen ist.
 */
import { defineAsyncComponent, type Component } from 'vue'
import type { SectionId } from '../../settings/settings-sections'

import { usePluginSlotsStore } from '../../stores/plugin-slots'
const lazy = defineAsyncComponent
const plugins = usePluginSlotsStore()
const SECTIONS: Record<Exclude<SectionId, `inbox-${string}`>, Component> = {
  // Allgemein (app-rahmen/85)
  general: lazy(() => import('./SettingsGeneralSection.vue')),

  // Dokumente (app-rahmen/85)
  documents: lazy(() => import('./SettingsDocumentsSection.vue')),

  // Ordner: ENVIRONMENT.md (ADR 0038)
  'environment-file': lazy(() => import('../environment-file/SettingsEnvironmentFile.vue')),

  // Anbieter › Vorgaben (app-rahmen/86)
  providers: lazy(() => import('./SettingsProviderDefaults.vue')),

  // Anbieter › Verbindungen und Diagnose (app-rahmen/86)
  connections: lazy(() => import('./SettingsProviderChecks.vue')),

  // Anbieter › Ollama (ollama-integration/09, G23)
  ollama: lazy(() => import('./ProviderOllama.vue')),

  // Autopilot (app-rahmen/89)
  autopilot: lazy(() => import('./SettingsAutopilot.vue')),

  // Workflow › Board (app-rahmen/90)
  workflow: lazy(() => import('./SettingsWorkflow.vue')),

  // Workflow › Vorlagen (app-rahmen/90)
  'workflow-templates': lazy(() => import('./SettingsTemplates.vue')),

  // Erweiterungen
  extensions: lazy(() => import('./SettingsExtensionsGroup.vue')),

  // MCP-Server (mcp-server/07 bis 09)
  'mcp-server': lazy(() => import('./SettingsMcpServerGroup.vue'))
}

defineProps<{ section: SectionId }>()
function core(id: SectionId): id is keyof typeof SECTIONS {
  return Object.hasOwn(SECTIONS, id)
}
</script>

<template>
  <component v-if="core(section)" :is="SECTIONS[section]" />
  <component v-else-if="plugins.panes.inboxSettings" :is="plugins.panes.inboxSettings" :section="section" />
</template>
