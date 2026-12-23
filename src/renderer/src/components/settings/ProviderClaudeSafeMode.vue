<script setup lang="ts">
/**
 * Zeile „Claude Code im abgesicherten Modus starten“ in Anbieter › Vorgaben (agenten-zugriff/11, Entscheidung vom
 * 2026-12-21): setzt `claudeSafeMode` sofort, für alle Ordner, ohne den Entwurf des Abschnitts. Die Folge steht als ein
 * Satz darunter, weil sie nicht offensichtlich ist: Mit `--safe-mode` bekommen die Turns keinen MCP-Server.
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useSettingsStore } from '../../stores/settings'
import SettingsRow from './SettingsRow.vue'

const t = useMessages()
const p = computed(() => t.value.providerSettings)
const settings = useSettingsStore()
</script>

<template>
  <SettingsRow :label="p.claudeSafeMode" :note="p.claudeSafeModeNote" setting="claude-safe-mode" scope="all">
    <input
      type="checkbox"
      name="claude-safe-mode"
      :checked="settings.values.claudeSafeMode"
      @change="settings.set('claudeSafeMode', ($event.target as HTMLInputElement).checked)"
    />
  </SettingsRow>
</template>
