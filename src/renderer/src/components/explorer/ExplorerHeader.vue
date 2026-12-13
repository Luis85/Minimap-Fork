<script setup lang="ts">
import { useMessages } from '../../composables/use-i18n'
import { useExplorerStore } from '../../stores/explorer'
import LoadingNotice from '../ui/LoadingNotice.vue'

/**
 * Kopf des Datei-Baums: oben rechts ein Platz für die Seitenleiste und, solange gelesen
 * wird, ein Ladehinweis. Gesucht wird über die Suche der App (Mod+P, `/`, app-rahmen/63).
 */
const store = useExplorerStore()
const t = useMessages()
</script>

<template>
  <header>
    <!-- Oben rechts wie im Reiter „Work“: „Alle zuklappen“ der Seitenleiste (SidePanel.vue). -->
    <div class="tools">
      <slot name="tools" />
    </div>
    <LoadingNotice v-if="!store.complete" class="tree-loading" :label="t.files.explorer.readingFolders" />
  </header>
</template>

<style scoped>
header {
  flex-shrink: 0;
}

/* Wie `.tools` im Session-Baum (SessionTree.vue). */
.tools {
  display: flex;
  justify-content: flex-end;
  padding: 0 12px 4px;
}

.tree-loading {
  padding: 3px 8px;
  font-size: var(--text-s);
}
</style>
