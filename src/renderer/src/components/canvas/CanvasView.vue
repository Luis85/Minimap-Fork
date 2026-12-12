<script setup lang="ts">
/**
 * Die Canvas-Datei einer Hälfte. Der Zustand liegt in `composables/use-canvas-document.ts`; hier kommen Wächter,
 * Dateiknoten und Markdown dazu (`use-canvas-content.ts`), Vue Flow zeichnet, und das Bearbeiten (Ziehen, Größe,
 * Kanten, Textfeld, Leisten, Tasten) ruft nur die Schritte aus `shared/canvas/edit.ts` auf, über
 * `use-canvas-editing.ts`, `use-canvas-connect.ts` und `use-canvas-keys.ts`. Der Ausschnitt passt sich nur beim
 * ersten Stand an.
 */
import type { Node as FlowNode } from '@xyflow/vue'
import { computed, markRaw, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { addEdge, moveNodes, resizeNode, setNodeFields } from '../../../../shared/canvas/edit'
import type { PaneId } from '../../../../shared/pane'
import { api } from '../../app/api'
import { canvasSlots } from '../../frame/pane-slots'
import { useDomEvent } from '../../composables/use-dom-event'
import { useExternalOpen } from '../../composables/use-external-open'
import type { CanvasTheme } from '../../canvas/colors'
import { canvasContextKey, type CanvasContext } from '../../composables/use-canvas-context'
import { useCanvasContent } from '../../composables/use-canvas-content'
import { useCanvasEditing } from '../../composables/use-canvas-editing'
import { useCanvasSurface } from '../../composables/use-canvas-surface'
import { useCanvasKeys } from '../../composables/use-canvas-keys'
import { useCanvasNotice } from '../../composables/use-canvas-notice'
import { createCanvasDocument } from '../../composables/use-canvas-document'
import type { CanvasMode } from '../../canvas/notice'
import { collapsedGroups, toFlow } from '../../canvas/flow'
import { doubleClickAddsText, dragSet, moveSelection, reconnectEdge } from '../../canvas/interaction'
import { useCanvasLeave } from '../../composables/use-canvas-leave'
import { markerColors as colorsOfEdges } from '../../canvas/sources'
import { createTextEdit } from '../../composables/use-text-edit'
import { useMessages } from '../../composables/use-i18n'
import { useEditingStore } from '../../stores/editing'
import { useLeaveGuardsStore } from '../../stores/leave-guards'
import FileSearch from '../search/FileSearch.vue'
import LoadingNotice from '../ui/LoadingNotice.vue'
import CanvasEdge from './CanvasEdge.vue'
import CanvasMarkers from './CanvasMarkers.vue'
import CanvasNode from './CanvasNode.vue'
import CanvasStyleBar from './CanvasStyleBar.vue'
import CanvasSurface from './CanvasSurface.vue'
import CanvasToolbar from './CanvasToolbar.vue'

const props = defineProps<{
  path: string
  /** Das Feld, in dem die Canvas steht: seine ID, auch der Slot der Canvas. */
  pane: PaneId
  /** Nur das aktive Feld reagiert auf die Tastatur. */
  active: boolean
}>()
const emit = defineEmits<{ mode: [mode: CanvasMode]; close: [] }>()

const t = useMessages()
const guards = useLeaveGuardsStore()
const editing = useEditingStore()
/** Die App ist immer dunkel (`nativeTheme.themeSource`). */
const theme: CanvasTheme = 'dark'

const canvas = createCanvasDocument({
  save: (text, baseHash, create) => editing.saveCanvas({ path: props.path, baseHash, text, create }),
  setTimer: (fn, ms) => {
    const id = setTimeout(fn, ms)
    return () => clearTimeout(id)
  }
})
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
  connect: (action) => {
    if (action.kind === 'connect') {
      const { fromNode, fromSide, toNode, toSide } = action
      canvas.apply((d) => addEdge(d, { fromNode, fromSide, toNode, toSide }).doc)
    } else {
      canvas.apply((d) => reconnectEdge(d, action.edge, action.end, action.node, action.side))
    }
  }
})
const { uid, store, surface, clearSelection } = controller
const markerColors = computed(() => colorsOfEdges(canvas.doc.value, theme))

// --- Dateiknoten und Markdown ---
const { files, images, htmls, sendWatched } = useCanvasContent({
  pane: props.pane,
  path: props.path,
  doc: canvas.doc,
  nodes: computed(() => graph.value.nodes),
  view: () => [controller.flow.viewport.value, store.dimensions]
})

// --- Bearbeiten ---
const edit = createTextEdit({
  textOf: (id) => {
    const found = canvas.doc.value?.nodes.find((n) => n.id === id)
    return found && found.type === 'text' ? (found.text ?? '') : undefined
  },
  commit: (id, text, undoGroup) => canvas.apply((d) => setNodeFields(d, [id], { text }), { undoGroup }),
  hold: (id) => canvas.hold(id),
  canEdit: () => canvas.canEdit.value,
  setTimer: (fn, ms) => {
    const id = setTimeout(fn, ms)
    return () => clearTimeout(id)
  }
})

// Ruhte die Datei, kommt vorgemerkter Text jetzt ins Dokument.
watch(canvas.canEdit, (can) => can && edit.resume())

const externalOpen = useExternalOpen()
/** Hinweis über der Fläche, solange eine Datei im Standardprogramm aufgeht oder wenn es nicht ging. */
const openBanner = computed(() => {
  if (externalOpen.opening.value) return { role: 'status', busy: true, text: t.value.files.preview.opening }
  const reason = externalOpen.failure.value
  return reason ? { role: 'alert', busy: undefined, text: t.value.files.preview.openFailed(reason) } : undefined
})

provide(canvasContextKey, {
  theme,
  uid,
  html: (key) => htmls.value[key],
  file: (path) => files.value[path]?.preview,
  resolved: (path) => files.value[path]?.path,
  image: (path) => images.value[path],
  openFile: (path) => void externalOpen.open(path),
  editable: () => editable.value,
  edit,
  resizeStart: controller.beginInteraction,
  resizeEnd: (id, box) => {
    canvas.apply((d) => resizeNode(d, id, box))
    controller.endInteraction()
  }
} satisfies CanvasContext)

const {
  selectedNodes,
  selectedEdges,
  selection,
  hasSelection,
  remove,
  addText,
  addGroup,
  addLink,
  searching,
  addFile,
  onNodeFields,
  onNodeStyle,
  onEdgeFields,
  onEdgeStyle,
  onFlip
} = useCanvasEditing({
  canvas,
  flow: controller.flow,
  selected: controller.selection,
  clearSelection,
  surface: () => surface.value,
  files,
  edit
})

/** Doppelklick auf die leere Fläche legt einen Textknoten an der Mausposition an. */
function onDoubleClick(event: MouseEvent): void {
  if (!doubleClickAddsText(editable.value, event.target)) return
  void addText(controller.flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }))
}

function onNodeDoubleClick({ node }: { node: FlowNode }): void {
  if (editable.value && node.type === 'text') edit.begin(node.id)
}

useCanvasKeys({
  undo: canvas.undo,
  redo: canvas.redo,
  move: (dx, dy) => {
    const chosen = selection.value
    // Aufeinanderfolgende Pfeiltasten auf derselben Auswahl sind ein Schritt.
    canvas.apply((d) => moveSelection(d, chosen, dx, dy), { undoGroup: `arrows:${[...chosen.nodes].sort().join(',')}` })
  },
  root: () => root.value,
  usable: () => usable.value,
  active: () => props.active,
  editable: () => editable.value,
  hasSelection: () => hasSelection.value,
  remove,
  clearSelection,
  selectAll: controller.selectAll
})

// --- Hinweise und Schließen ---
const { notice, noticeButtons } = useCanvasNotice(canvas, () => emit('close'))

const { hasUnsaved, confirmLeave, prepareLeave, onUnload, close } = useCanvasLeave({
  path: props.path,
  usable: () => usable.value,
  canvas,
  edit
})
defineExpose({ confirmLeave })

// --- Wächter ---
const unsubscribe: (() => void)[] = []
useDomEvent('window', 'beforeunload', onUnload)
onMounted(() => {
  guards.registerLeaveGuard(props.pane, confirmLeave, hasUnsaved, prepareLeave)
  unsubscribe.push(
    api.canvas.onUpdate((update) => {
      // Kann noch zur vorigen Canvas gehören oder zu einem anderen Feld.
      if (update.slot !== props.pane || update.path !== props.path) return
      canvas.receive(update.state)
    }),
    api.canvas.onFiles((update) => {
      if (update.slot !== props.pane) return
      files.value = { ...files.value, ...update.files }
    })
  )
  canvasSlots.claim(props.pane, confirmLeave)
  api.canvas.show({ slot: props.pane, path: props.path })
  sendWatched(true)
})
onBeforeUnmount(() => {
  guards.unregisterLeaveGuard(props.pane, confirmLeave)
  for (const off of unsubscribe) off()
  // Nur wer den Slot noch hält, beendet die Beobachtung, nicht die einer neuen Ansicht desselben Feldes (`pane-slots.ts`).
  if (canvasSlots.release(props.pane, confirmLeave)) api.canvas.show({ slot: props.pane })
  close()
})
</script>

<template>
  <div ref="root" class="canvas-view" role="group" :aria-label="t.files.canvas.label" :data-active="active">
    <LoadingNotice v-if="canvas.mode.value === 'loading'" class="notice" :label="t.files.canvas.loading" />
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
      <CanvasSurface
        :controller="controller"
        :node-types="nodeTypes"
        :edge-types="edgeTypes"
        @dblclick="onDoubleClick"
        @node-double-click="onNodeDoubleClick"
      >
        <template #markers><CanvasMarkers :uid="uid" :colors="markerColors" /></template>
        <CanvasToolbar
          :disabled="!editable"
          @text="addText()"
          @file="searching = true"
          @link="addLink"
          @group="addGroup"
        />
        <CanvasStyleBar
          v-if="editable && hasSelection"
          :nodes="selectedNodes"
          :edges="selectedEdges"
          @node-fields="onNodeFields"
          @node-style="onNodeStyle"
          @edge-fields="onEdgeFields"
          @edge-style="onEdgeStyle"
          @flip="onFlip"
          @remove="remove"
        />
      </CanvasSurface>
      <FileSearch v-if="searching" @close="searching = false" @open="addFile" />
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
