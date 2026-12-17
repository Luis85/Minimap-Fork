<script setup lang="ts">
/**
 * Die Übersicht der Whiteboards im Hauptbereich (whiteboards/02, Spec Entscheidungen 1 und 2):
 * Ribbon und „Gehe zu › Whiteboards“ öffnen sie. Sie zeigt die Boards des gewählten
 * Speicherbereichs als schlichte Liste; ein Board öffnet sich im Canvas-Editor
 * (whiteboard-canvas/01). Die Kacheln folgen in whiteboards/03. Im schmalen Fenster,
 * wenn die Seitenleiste eine Schublade ist, trägt der Kopf den Speicherbereich selbst.
 */
import { computed, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useDrawerStore } from '../../stores/drawer'
import { useWhiteboardLibraryStore } from '../../stores/whiteboard-library'
import { useWhiteboardScopeStore } from '../../stores/whiteboard-scope'
import WhiteboardEditor from './WhiteboardEditor.vue'
import WhiteboardScopeSwitch from './WhiteboardScopeSwitch.vue'

defineEmits<{ back: [] }>()

const t = useMessages()
const drawer = useDrawerStore()
const scope = useWhiteboardScopeStore()
const library = useWhiteboardLibraryStore()

watch(
  () => scope.scope,
  (next) => void library.load(next),
  { immediate: true }
)

/** Die Boards des gewählten Bereichs ohne Archiv; bis die Bibliothek geladen ist, keine. */
const boards = computed(() =>
  library.library?.scope === scope.scope ? library.library.boards.filter((board) => !board.archived) : []
)
</script>

<template>
  <WhiteboardEditor v-if="library.opened" :board="library.opened" @close="library.close()" />
  <section v-else class="page whiteboards" aria-labelledby="whiteboards-title">
    <header>
      <div class="title-row">
        <h1 id="whiteboards-title" class="page-title">{{ t.whiteboards.title }}</h1>
        <WhiteboardScopeSwitch v-if="drawer.narrow" />
      </div>
    </header>
    <div class="body">
      <ul v-if="boards.length > 0" class="boards" :aria-label="t.whiteboards.all">
        <li v-for="board in boards" :key="board.id">
          <button
            type="button"
            class="button quiet"
            @click="library.open({ scope: scope.scope, path: board.path, name: board.name })"
          >
            {{ board.name }}
          </button>
        </li>
      </ul>
      <p v-else class="notice empty">{{ t.whiteboards.empty }}</p>
    </div>
  </section>
</template>

<style scoped>
.whiteboards {
  flex: 1;
}

.boards {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
