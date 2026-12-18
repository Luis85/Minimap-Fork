<script setup lang="ts">
/**
 * Abschnitt „Autopilot“ der Seite Einstellungen (app-rahmen/89, Entscheidungen 4, 5 und 16; Entwurf
 * `AbschnittAutopilot.vue` aus app-rahmen/83): Abholen, Vorlagen und Session in Zeilen (`AutopilotSettings.vue`), ohne
 * „Übernehmen“. Laden, Schreiben nach der Frist und das Zustandswort: `composables/use-autopilot-section.ts`. Die
 * Geltung „Dieser Ordner“ steht im Kopf der Seite, weil der ganze Abschnitt nur für den geöffneten Ordner gilt.
 */
import { useAutopilotSection } from '../../composables/use-autopilot-section'
import AutopilotSettings from '../autopilot/AutopilotSettings.vue'

const { draft, checkable, refusals, state, change } = useAutopilotSection()
</script>

<template>
  <div class="settings-autopilot">
    <p v-if="state" class="settings-autopilot-state" :class="{ error: state.failed }" role="status">
      {{ state.word }}
    </p>
    <AutopilotSettings v-if="draft && checkable" :draft="draft" :refusals="refusals" @change="change" />
  </div>
</template>

<style scoped>
.settings-autopilot-state {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
  overflow-wrap: anywhere;
}

.settings-autopilot-state.error {
  color: var(--red);
}
</style>
