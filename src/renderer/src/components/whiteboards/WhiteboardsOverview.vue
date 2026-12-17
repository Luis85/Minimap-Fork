<script setup lang="ts">
/**
 * Die Übersicht der Whiteboards im Hauptbereich (whiteboards/02 und 03, Spec Entscheidungen 1,
 * 2 und 11): Ribbon und „Gehe zu › Whiteboards“ öffnen sie. Sie zeigt die Boards des gewählten
 * Speicherbereichs als Kacheln mit Vorschau; Suche (hier) und Ansicht (Seitenleiste: „Alle
 * Whiteboards“, „Ohne Gruppe“) wirken zusammen. Ein Board öffnet sich im Canvas-Editor
 * (whiteboard-canvas/01). Die Übersicht bleibt dabei stehen, nur verborgen: Zurück findet
 * denselben Ausschnitt (Suche und Ansicht im Store), die Kachel des Boards bekommt den Fokus und
 * liest ihre Vorschau neu. Im schmalen Fenster trägt der Kopf den Speicherbereich selbst.
 * Eine Gruppe als Ansicht trägt ihren vollständigen Pfad als Titel; das Kontextmenü einer
 * Kachel ordnet das Board einer Gruppe zu (whiteboards/04).
 */
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import type { WhiteboardLibrary } from '../../../../shared/contract/whiteboards'
import { groupPathText, groupTree } from '../../../../shared/whiteboards/group-tree'
import { useMessages } from '../../composables/use-i18n'
import { useNewWhiteboard } from '../../composables/use-new-whiteboard'
import { useDrawerStore } from '../../stores/drawer'
import { useWhiteboardLibraryStore } from '../../stores/whiteboard-library'
import { useWhiteboardOverviewStore } from '../../stores/whiteboard-overview'
import { useWhiteboardPreviewsStore } from '../../stores/whiteboard-previews'
import { useWhiteboardScopeStore } from '../../stores/whiteboard-scope'
import { overviewResult, shownView } from '../../whiteboards/overview-filter'
import WhiteboardTileGroups from './WhiteboardTileGroups.vue'
import WhiteboardEditor from './WhiteboardEditor.vue'
import WhiteboardScopeSwitch from './WhiteboardScopeSwitch.vue'
import WhiteboardTile from './WhiteboardTile.vue'
import WhiteboardTemplates from './WhiteboardTemplates.vue'
import { useWhiteboardTemplatesStore } from '../../stores/whiteboard-templates'

type Board = WhiteboardLibrary['boards'][number]

defineEmits<{ back: [] }>()

const t = useMessages()
const drawer = useDrawerStore()
const scope = useWhiteboardScopeStore()
const library = useWhiteboardLibraryStore()
const overview = useWhiteboardOverviewStore()
const previews = useWhiteboardPreviewsStore()
const grid = useTemplateRef<HTMLElement>('grid')
const newWhiteboard = useNewWhiteboard()
/** Statt der Boards die Vorlagen (whiteboard-vorlagen/01). */
const templates = useWhiteboardTemplatesStore()

watch(
  () => scope.scope,
  (next) => {
    // Vorschauen gelten für den Stand beim Laden: Eine neue Übersicht liest sie neu.
    previews.clear()
    void library.load(next)
  },
  { immediate: true }
)

/** Die Bibliothek des gewählten Bereichs; bis sie geladen ist, keine. */
const current = computed(() => (library.library?.scope === scope.scope ? library.library : undefined))
/** Die Ansicht, die gilt: eine verschwundene Gruppe zeigt „Alle Whiteboards“. */
const shown = computed(() => shownView(overview.view, current.value?.groups ?? []))
const result = computed(() => overviewResult(current.value?.boards ?? [], { query: overview.query, view: shown.value }))
const tileGroups = useTemplateRef('tileGroups')
const title = computed(() =>
  shown.value === 'ungrouped'
    ? t.value.whiteboards.ungrouped
    : shown.value === 'all'
      ? t.value.whiteboards.title
      : groupPathText(tree.value, shown.value)
)

/** Die Gruppe einer Kachel mit vollständigem Pfad: Gleiche Namen unter verschiedenen Eltern bleiben unterscheidbar. */
const tree = computed(() => groupTree(current.value?.groups ?? []))
const groupOf = (board: Board): string =>
  (board.group !== undefined ? groupPathText(tree.value, board.group) : '') || t.value.whiteboards.ungrouped

function open(board: Board): void {
  overview.remember(board.id)
  library.open({ scope: scope.scope, path: board.path, name: board.name })
}

/** Zurück aus dem Editor: Die Kachel des Boards liest neu und bekommt den Fokus. */
watch(
  () => library.opened,
  async (now, before) => {
    if (now || !before) return
    previews.refresh({ scope: before.scope, path: before.path })
    await nextTick()
    const id = overview.lastOpened
    const tile = [...(grid.value?.querySelectorAll<HTMLElement>('.board-tile') ?? [])].find(
      (element) => element.dataset['id'] === id
    )
    tile?.querySelector<HTMLElement>('.tile-open')?.focus()
  }
)
</script>

<template>
  <div class="whiteboards-page">
    <WhiteboardEditor v-if="library.opened" :board="library.opened" @close="library.close()" />
    <WhiteboardTemplates v-if="templates.shown" v-show="!library.opened" />
    <section v-show="!library.opened && !templates.shown" class="page whiteboards" aria-labelledby="whiteboards-title">
      <header>
        <div class="title-row">
          <h1 id="whiteboards-title" class="page-title">{{ title }}</h1>
          <WhiteboardScopeSwitch v-if="drawer.narrow" />
          <div class="actions">
            <button type="button" class="button primary new-board" aria-haspopup="dialog" @click="newWhiteboard()">
              {{ t.whiteboardCreate.open }}
            </button>
          </div>
        </div>
        <input
          :value="overview.query"
          type="search"
          class="search board-search"
          autocomplete="off"
          :placeholder="t.whiteboards.search"
          :aria-label="t.whiteboards.search"
          @input="overview.search(($event.target as HTMLInputElement).value)"
        />
      </header>
      <div class="body">
        <div v-if="result.kind === 'boards'" ref="grid" class="board-grid" :aria-label="title" role="list">
          <div
            v-for="board in result.boards"
            :key="board.id"
            role="listitem"
            @contextmenu.prevent="tileGroups?.showMenu(board, $event)"
          >
            <WhiteboardTile :scope="scope.scope" :board="board" :group="groupOf(board)" @open="open(board)" />
          </div>
        </div>
        <p v-else-if="result.kind === 'noMatch'" class="notice empty">{{ t.whiteboards.noMatch }}</p>
        <p v-else class="notice empty">{{ t.whiteboards.empty }}</p>
      </div>
    </section>
    <WhiteboardTileGroups ref="tileGroups" />
  </div>
</template>

<style scoped>
/* Eine Wurzel für `v-show` der Hauptseiten; Editor und Übersicht bleiben Kinder des Hauptbereichs. */
.whiteboards-page {
  display: contents;
}

.whiteboards {
  flex: 1;
}

.board-search {
  width: min(360px, 100%);
}

.board-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(224px, 100%), 1fr));
  gap: 14px;
}
</style>
