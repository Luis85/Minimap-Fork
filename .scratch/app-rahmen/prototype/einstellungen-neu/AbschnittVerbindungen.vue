<script setup lang="ts">
/**
 * Abschnitt „Anbieter › Verbindungen und Diagnose“ (app-rahmen/83, offen im Plan): die echten Prüfungen der Anbieter,
 * getrennt von den Vorgaben. Sie prüfen und melden ab, ohne etwas zu speichern.
 */
import { useProviderSettingsStore } from '@src/renderer/src/stores/provider-settings'
import ProviderConnections from '@src/renderer/src/components/settings/ProviderConnections.vue'
import ProviderDiagnostics from '@src/renderer/src/components/settings/ProviderDiagnostics.vue'

const store = useProviderSettingsStore()
void store.load()
</script>

<template>
  <div class="settings-checks" data-setting="cli">
    <ProviderConnections />
    <ProviderDiagnostics />
  </div>
</template>
