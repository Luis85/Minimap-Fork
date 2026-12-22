<script setup lang="ts">
import { useMessages } from '../../composables/use-i18n'
import ModalDialog from '../ui/ModalDialog.vue'

/**
 * Behaltene Sandbox-Projekte ziehen um, bevor Minimap endet (sandbox-projekt/09). Ein Umzug lässt sich nicht
 * unterbrechen; der Dialog geht von selbst, wenn keiner mehr läuft.
 */
defineProps<{ names: readonly string[] }>()
const t = useMessages()
</script>

<template>
  <ModalDialog busy class="modal-dialog question-dialog sandbox-moving" aria-labelledby="sandbox-moving-title">
    <header class="dialog-heading">
      <h1 id="sandbox-moving-title" tabindex="-1" autofocus>{{ t.sandbox.quit.closing }}</h1>
    </header>
    <ul class="moving" role="status">
      <li v-for="name in names" :key="name">
        <span class="name truncate" :title="name">{{ name }}</span>
        <span class="status-label status-running">
          <span class="spinner" aria-hidden="true"></span>
          <span class="status-word">{{ t.sandbox.quit.moving }}</span>
        </span>
      </li>
    </ul>
  </ModalDialog>
</template>

<style scoped>
/* Rahmen und Kopf: `modal-dialog` und `question-dialog` in styles/dialogs.css. */
.moving {
  display: grid;
  gap: 8px;
  max-height: 320px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.moving > li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.name {
  min-width: 0;
  font-weight: 650;
}
</style>
