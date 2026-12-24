<script setup lang="ts">
/**
 * Die Canvas-Datei einer Hälfte oder ein Board der Whiteboard-Bibliothek. Der Zustand liegt in
 * `composables/use-canvas-document.ts`, je Datei einer für beide Einstiege (`stores/canvas-documents.ts`,
 * whiteboard-canvas/01); hier kommen Wächter, Dateiknoten, Markdown (`use-canvas-content.ts`) und Freihand
 * (`use-canvas-ink.ts`, whiteboard-canvas/03) dazu, Vue Flow zeichnet, und das Bearbeiten (Ziehen, Größe, Kanten,
 * Textfeld, Leisten, Tasten) ruft nur die Schritte aus `shared/canvas/edit.ts` auf, über `use-canvas-editing.ts`,
 * `use-canvas-connect.ts` und `use-canvas-keys.ts`. Der Ausschnitt passt sich nur beim ersten Stand an.
 */
import { computed, markRaw, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { moveNodes } from '../../../../shared/canvas/edit'
import type { PaneId } from '../../../../shared/pane'
import { api } from '../../app/api'
import type { CanvasTheme } from '../../canvas/colors'
import { useCanvasBoard } from '../../composables/use-canvas-board'
import { useCanvasContent } from '../../composables/use-canvas-content'
import { useCanvasEditing } from '../../composables/use-canvas-editing'
import { useCanvasInk } from '../../composables/use-canvas-ink'
import { useCanvasSurface } from '../../composables/use-canvas-surface'
import { useCanvasKeys } from '../../composables/use-canvas-keys'
import { useCanvasNotice } from '../../composables/use-canvas-notice'
import { useWhiteboardSync } from '../../composables/use-whiteboard-sync'
import type { WhiteboardScope } from '../../../../shared/contract/whiteboard-library'
import { useCanvasDocumentsStore } from '../../stores/canvas-documents'
import { applyConnect } from '../../canvas/connect'
import type { CanvasMode } from '../../canvas/notice'
import { collapsedGroups, toFlow } from '../../canvas/flow'
import { dragSet } from '../../canvas/interaction'
import { useCanvasLeave } from '../../composables/use-canvas-leave'
import { useCanvasSync } from '../../composables/use-canvas-sync'
import { useCanvasViewContext } from '../../composables/use-canvas-view-context'
import { markerColors as colorsOfEdges } from '../../canvas/sources'
import { useMessages } from '../../composables/use-i18n'
import FileSearch from '../search/FileSearch.vue'
import ContextMenu from '../ui/ContextMenu.vue'
import LoadingNotice from '../ui/LoadingNotice.vue'
import CanvasBoardHead from './CanvasBoardHead.vue'
import CanvasEdge from './CanvasEdge.vue'
import CanvasInk from './CanvasInk.vue'
import CanvasInspector from './CanvasInspector.vue'
import CanvasMarkers from './CanvasMarkers.vue'
import CanvasNode from './CanvasNode.vue'
import CanvasQuickBar from './CanvasQuickBar.vue'
import CanvasStyleBar from './CanvasStyleBar.vue'
import CanvasSurface from './CanvasSurface.vue'
import CanvasToolbar from './CanvasToolbar.vue'

const props = defineProps<{
  path: string
  /** Das Feld, in dem die Canvas steht: seine ID, auch der Slot der Canvas. Ohne: ein Board der Bibliothek. */
  pane?: PaneId
  /** Der Bereich des Boards aus der Bibliothek; ohne liegt die Datei im Projekt. */
  scope?: WhiteboardScope
  /** Nur das aktive Feld reagiert auf die Tastatur. */
  active: boolean
  /** Der Name eines Boards der Bibliothek für seinen Kopf über der Fläche. */
  name?: string | undefined
  /** Die Kennung der Überschrift im Kopf, für `aria-labelledby` der Seite. */
  headingId?: string | undefined
}>()
const emit = defineEmits<{ mode: [mode: CanvasMode]; close: [] }>()

const t = useMessages()
/** Die App ist immer dunkel (`nativeTheme.themeSource`). */
const theme: CanvasTheme = 'dark'
/** Ein Board der Bibliothek: randlose Fläche, Werkzeuge links, Schnellaktionen und Inspektor (whiteboard-canvas/07). */
const board = props.pane === undefined
// Dieselbe Datei hat über Explorer und Bibliothek dasselbe Dokument; nur die Datei bestimmt, wohin es schreibt.
const shared = useCanvasDocumentsStore().acquire({ scope: props.scope ?? 'project', path: props.path })
const canvas = shared.document
watch(canvas.mode, (mode) => emit('mode', mode), { immediate: true })

const usable = computed(() => canvas.mode.value === 'edit' || canvas.mode.value === 'readOnly')
/** Nur im Stand `edit` und solange das Speichern nicht ruht ändert sich etwas; sonst heißt es nur ansehen. */
const editable = canvas.canEdit
const root = ref<HTMLElement>()

// --- Vue Flow ---
const nodeTypes = Object.fromEntries(
  (['text', 'file', 'link', 'group'] as const).map((type) => [type, markRaw(CanvasNode)])
)
const edgeTypes = { canvas: markRaw(CanvasEdge) }

const collapsed = computed(() => collapsedGroups(canvas.doc.value))
const graph = computed(() => toFlow(canvas.doc.value ?? { nodes: [], edges: [] }, { collapsed: collapsed.value }))
const controller = useCanvasSurface({
  graph,
  editable: () => editable.value,
  hold: canvas.hold,
  expand: (ids) => (canvas.doc.value ? dragSet(canvas.doc.value, ids) : ids),
  move: (ids, dx, dy) => canvas.apply((d) => moveNodes(d, ids, dx, dy)),
  connect: (action) => canvas.apply((d) => applyConnect(d, action))
})
const { uid, store, surface, clearSelection } = controller

// --- Dateiknoten und Markdown ---
const { files, lookup, sendWatched } = useCanvasContent({
  watchFiles: (watched) =>
    props.pane === undefined
      ? api.whiteboardLibrary.watchFiles({ scope: props.scope ?? 'project', path: props.path, files: watched })
      : api.canvas.watchFiles({ slot: props.pane, canvasPath: props.path, files: watched }),
  doc: canvas.doc,
  nodes: computed(() => graph.value.nodes),
  view: () => [controller.flow.viewport.value, store.dimensions]
})

// --- Bearbeiten ---
const { edit, openBanner } = useCanvasViewContext({ ...controller, canvas, theme, lookup })

/** Auswahl, Leisten und neue Knoten; `reactive`, damit die Vorlage Werte statt Refs sieht. */
const bars = reactive(
  useCanvasEditing({
    canvas,
    flow: controller.flow,
    selected: controller.selection,
    clearSelection,
    surface: () => surface.value,
    files,
    edit
  })
)
/** Schnellaktionen, Kontextmenü und Inspektor eines Boards. */
const view = reactive(
  useCanvasBoard({
    doc: canvas.doc,
    apply: (change) => canvas.apply(change),
    editable: () => editable.value,
    flow: controller.flow,
    surface: () => surface.value,
    selection: computed(() => bars.selection),
    clearSelection,
    remove: bars.remove
  })
)

const ink = reactive(useCanvasInk({ canvas, controller, bars, root, active: () => props.active, tools: board }))
useCanvasKeys({
  undo: canvas.undo,
  redo: canvas.redo,
  move: bars.moveBy,
  root: () => root.value,
  usable: () => usable.value,
  active: () => props.active,
  editable: () => editable.value,
  hasSelection: () => bars.hasSelection,
  remove: bars.remove,
  clearSelection,
  selectAll: controller.selectAll
})

// --- Hinweise und Schließen ---
const { notice, noticeButtons } = useCanvasNotice(canvas, () => emit('close'))

const leave = useCanvasLeave({ path: props.path, usable: () => usable.value, canvas, edit, release: shared.release })
defineExpose({ confirmLeave: leave.confirmLeave })

// --- Wächter, Stand vom Hauptprozess und Slot des Feldes, in der Bibliothek der Wächter des Boards ---
const sync =
  props.pane === undefined
    ? useWhiteboardSync({ scope: props.scope ?? 'project', path: props.path, canvas, files, sendWatched, leave })
    : useCanvasSync({ pane: props.pane, path: props.path, canvas, files, sendWatched, leave })
onMounted(sync.start)
onBeforeUnmount(sync.stop)
</script>

<template>
  <div ref="root" class="canvas-view" role="group" :aria-label="t.canvas.label" :data-active="active">
    <LoadingNotice v-if="canvas.mode.value === 'loading'" class="notice" :label="t.canvas.loading" />
    <template v-else-if="usable && canvas.doc.value">
      <p v-if="notice" class="canvas-banner notice-banner" :class="`is-${notice.kind}`" role="status">
        <span>{{ notice.text }}</span>
        <button v-for="action in noticeButtons" :key="action.label" type="button" class="button" @click="action.run()">
          {{ action.label }}
        </button>
      </p>
      <p v-if="openBanner" class="canvas-banner notice-banner" :role="openBanner.role" :aria-busy="openBanner.busy">
        {{ openBanner.text }}
      </p>
      <div class="canvas-stage" :class="{ board, drawing: ink.drawing }">
        <CanvasSurface
          :controller="controller"
          :node-types="nodeTypes"
          :edge-types="edgeTypes"
          @dblclick="bars.onDoubleClick"
          @node-double-click="bars.onNodeDoubleClick"
          @node-context-menu="board && view.onNodeMenu($event)"
          @edge-context-menu="board && view.onEdgeMenu($event)"
        >
          <template #markers><CanvasMarkers :uid="uid" :colors="colorsOfEdges(canvas.doc.value, theme)" /></template>
          <CanvasBoardHead
            v-if="board"
            :name="name ?? ''"
            :heading-id="headingId"
            :disabled="!editable"
            @content="bars.searching = true"
            @more="(x, y) => view.openMenu(x, y, false)"
          />
          <template v-else>
            <CanvasToolbar
              :disabled="!editable"
              @text="bars.addText()"
              @file="bars.searching = true"
              @link="bars.addLink"
              @group="bars.addGroup"
            />
            <CanvasStyleBar
              v-if="editable && bars.hasSelection"
              :nodes="bars.selectedNodes"
              :edges="bars.selectedEdges"
              @node-fields="bars.onNodeFields"
              @node-style="bars.onNodeStyle"
              @edge-fields="bars.onEdgeFields"
              @edge-style="bars.onEdgeStyle"
              @flip="bars.onFlip"
              @remove="bars.remove"
            />
          </template>
          <template #overlay>
            <CanvasInk :ink="ink" />
            <CanvasToolbar
              v-if="board"
              vertical
              class="palette"
              :disabled="!editable"
              :drawing="ink.drawing"
              :draw-disabled="!ink.writable"
              @select="ink.finish()"
              @sticky="ink.sticky()"
              @draw="ink.draw()"
              @text="bars.addText()"
              @file="bars.searching = true"
              @link="bars.addLink"
              @group="bars.addGroup"
              @undo="canvas.undo()"
              @redo="canvas.redo()"
            />
            <CanvasQuickBar
              v-if="board && editable && bars.hasSelection"
              :target="view.target"
              :area="view.area"
              :nodes="bars.selectedNodes"
              :edges="bars.selectedEdges"
              @node-fields="bars.onNodeFields"
              @node-style="bars.onNodeStyle"
              @edge-fields="bars.onEdgeFields"
              @edge-style="bars.onEdgeStyle"
              @flip="bars.onFlip"
              @remove="bars.remove"
              @more="(x, y) => view.openMenu(x, y, true)"
            />
          </template>
        </CanvasSurface>
        <CanvasInspector
          v-if="board && view.inspectorOpen && view.subject"
          :subject="view.subject"
          :board-name="name ?? ''"
          :editable="editable"
          @close="view.closeInspector"
          @geometry="view.setGeometry"
          @node-fields="bars.onNodeFields"
          @node-style="bars.onNodeStyle"
          @edge-fields="bars.onEdgeFields"
          @edge-style="bars.onEdgeStyle"
          @flip="bars.onFlip"
          @remove="bars.remove"
          @edit-text="edit.begin"
          @jump="view.jump"
          @fit="view.fitSelection"
        />
      </div>
      <ContextMenu
        v-if="view.menu"
        :items="view.menuItems"
        :x="view.menu.x"
        :y="view.menu.y"
        :label="t.whiteboardEditor.menu.label"
        @close="view.closeMenu"
      />
      <FileSearch v-if="bars.searching" @close="bars.searching = false" @open="bars.addFile" />
    </template>
  </div>
</template>

<style scoped>
.canvas-view {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--base);
}

/* Fläche und Inspektor nebeneinander; das Board reicht ohne Abstand an alle Kanten (whiteboard-canvas/07). */
.canvas-stage {
  position: relative;
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
}

.canvas-stage.board {
  container-type: inline-size;
}

/* Die Werkzeuge eines Boards schweben links unter dem Kopf. */
.canvas-stage :deep(.palette) {
  position: absolute;
  top: 56px;
  left: 10px;
  z-index: 10;
}

/* Im Zeichenmodus zeigt die Fläche überall den Stift (whiteboard-canvas/03). */
.canvas-stage.drawing :deep(.vue-flow),
.canvas-stage.drawing :deep(.vue-flow *) {
  cursor: crosshair;
}

/* Schmal überdeckt der Inspektor die Fläche, statt sie zu teilen. */
@container (max-width: 620px) {
  .canvas-stage.board :deep(.inspector) {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 20;
  }
}

/* Der Hinweis selbst wie in der Vorschau: `.notice-banner` in styles/components.css. */
.canvas-banner .button {
  white-space: normal;
}

.notice {
  margin: 0;
  padding: 16px;
  color: var(--muted);
}

/* Rahmen und Farbe der Knoten zeichnet `CanvasNode`; die Vorgaben von Vue Flow für Knotenarten (auch `group`) entfallen. */
.canvas-view :deep(.vue-flow__node) {
  color: inherit;
  border: 0;
}
</style>
