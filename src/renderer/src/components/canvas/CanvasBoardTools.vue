<script setup lang="ts">
/**
 * Was ein Whiteboard frei über der Fläche trägt (whiteboard-canvas/07, Spec Entscheidung 7): links die Werkzeuge,
 * an der Auswahl die Schnellaktionen. Ihren Zustand halten die Composables der Ansicht.
 */
import type { UnwrapNestedRefs } from 'vue'
import type { useCanvasBoard } from '../../composables/use-canvas-board'
import type { useCanvasEditing } from '../../composables/use-canvas-editing'
import type { CanvasInk } from '../../composables/use-canvas-ink'
import CanvasQuickBar from './CanvasQuickBar.vue'
import CanvasToolbar from './CanvasToolbar.vue'

defineProps<{
  bars: UnwrapNestedRefs<ReturnType<typeof useCanvasEditing>>
  view: UnwrapNestedRefs<ReturnType<typeof useCanvasBoard>>
  ink: CanvasInk
  editable: boolean
}>()
const emit = defineEmits<{ file: []; undo: []; redo: [] }>()
</script>

<template>
  <CanvasToolbar
    vertical
    class="palette"
    :disabled="!editable"
    :drawing="ink.drawing"
    :draw-disabled="!ink.writable"
    @select="ink.finish()"
    @sticky="ink.sticky()"
    @draw="ink.draw()"
    @text="bars.addText()"
    @file="emit('file')"
    @link="bars.addLink"
    @group="bars.addGroup"
    @undo="emit('undo')"
    @redo="emit('redo')"
  />
  <CanvasQuickBar
    v-if="editable && bars.hasSelection"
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
