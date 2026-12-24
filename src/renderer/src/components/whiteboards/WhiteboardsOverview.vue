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
 * Kachel ordnet das Board einer Gruppe zu (whiteboards/04). Angeheftete Boards der Ansicht stehen
 * in einem eigenen Abschnitt vorn; Ziehen ordnet innerhalb eines Abschnitts um, wie „Nach vorne“
 * und „Nach hinten“ im Kachelmenü (whiteboards/05). Beides gilt nur für die gezeigte Ansicht.
 */
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import type { WhiteboardLibrary } from '../../../../shared/contract/whiteboard-library'
import { groupPathText, groupTree } from '../../../../shared/whiteboards/group-tree'
import { useMessages } from '../../composables/use-i18n'
import { useNewWhiteboard } from '../../composables/use-new-whiteboard'
import { useWhiteboardPriority } from '../../composables/use-whiteboard-priority'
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
import AppIcon from '../ui/AppIcon.vue'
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
const priority = useWhiteboardPriority()

/** Die Abschnitte der Kacheln: mit Angehefteten zwei mit Überschrift, sonst einer ohne. */
const sections = computed(() => {
  if (result.value.kind !== 'boards') return []
  const { pinned, rest } = priority.arrange(result.value.boards)
  const words = t.value.whiteboards.priority
  if (!pinned.length) return [{ key: 'rest', heading: undefined, boards: rest }]
  return [
    { key: 'pinned', heading: words.section(words.pinned, pinned.length), boards: pinned },
    ...(rest.length ? [{ key: 'rest', heading: words.section(words.others, rest.length), boards: rest }] : [])
  ]
})

/** Ziehen: die gezogene Kachel und die, auf der sie gerade liegt; nur im selben Abschnitt. */
const dragged = ref<string>()
const over = ref<string>()
const sameSection = (a: string, b: string): boolean => a !== b && priority.isPinned(a) === priority.isPinned(b)

function dragStart(board: Board, event: DragEvent): void {
  dragged.value = board.id
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', board.name)
  }
}

function dragOver(board: Board, event: DragEvent): void {
  if (dragged.value === undefined || !sameSection(dragged.value, board.id)) return
  event.preventDefault()
  over.value = board.id
}

function drop(board: Board): void {
  const id = dragged.value
  dragEnd()
  if (id !== undefined && sameSection(id, board.id)) priority.moveTo(id, board.id)
}

function dragEnd(): void {
  dragged.value = undefined
  over.value = undefined
}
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
        <div v-if="result.kind === 'boards'" ref="grid" class="board-sections">
          <section v-for="part in sections" :key="part.key" class="board-section">
            <h2 v-if="part.heading" class="board-section-head">
              <AppIcon v-if="part.key === 'pinned'" name="pin" class="small" />{{ part.heading }}
            </h2>
            <div class="board-grid" :aria-label="part.heading ?? title" role="list">
              <div
                v-for="board in part.boards"
                :key="board.id"
                role="listitem"
                @contextmenu.prevent="tileGroups?.showMenu(board, $event)"
                @dragstart="dragStart(board, $event)"
                @dragover="dragOver(board, $event)"
                @drop.prevent="drop(board)"
                @dragend="dragEnd"
              >
                <WhiteboardTile
                  :scope="scope.scope"
                  :board="board"
                  :group="groupOf(board)"
                  :pinned="priority.isPinned(board.id)"
                  :class="{ dragging: dragged === board.id, 'drop-target': over === board.id }"
                  @open="open(board)"
                  @pin="void priority.toggle(board.id)"
                />
              </div>
            </div>
          </section>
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

.board-sections {
  display: grid;
  gap: 18px;
}

.board-section-head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 8px;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

.board-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(224px, 100%), 1fr));
  gap: 14px;
}
</style>
