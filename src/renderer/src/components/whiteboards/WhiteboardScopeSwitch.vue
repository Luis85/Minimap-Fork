<script setup lang="ts">
/**
 * Der Umschalter des Speicherbereichs (whiteboards/02, Clickdummy `picker`): „Projekt“ und
 * „Persönlich“ als Segmente, das aktive gedrückt. Steht in der Seitenleiste und, solange sie im
 * schmalen Fenster eine Schublade ist, im Kopf der Übersicht.
 */
import { useMessages } from '../../composables/use-i18n'
import { useWhiteboardScopeStore, WHITEBOARD_SCOPES } from '../../stores/whiteboard-scope'

const t = useMessages()
const store = useWhiteboardScopeStore()
</script>

<template>
  <div class="segmented scope-switch" role="group" :aria-label="t.whiteboards.scope.label">
    <button
      v-for="scope in WHITEBOARD_SCOPES"
      :key="scope"
      type="button"
      :data-scope="scope"
      :aria-pressed="store.scope === scope"
      @click="store.choose(scope)"
    >
      {{ t.whiteboards.scope[scope] }}
    </button>
  </div>
</template>

<style scoped>
.scope-switch > button {
  flex: 1;
  min-width: 0;
  font-size: var(--text-m);
}
</style>
