<script setup lang="ts">
/**
 * Das Whiteboard über der App (app-whiteboards/02): eine durchsichtige Fläche unter der Titelzeile mit der Zeichnung
 * der gezeigten Seite. Mit Stift und Pfeil gehören ihr Maus und Tasten, die App darunter ist `inert` (`App.vue`). Mit dem
 * Laserpointer (app-whiteboards/04) gehen Maus und Tasten durch sie hindurch an die App.
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUnmounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch
} from 'vue'
import {
  emptyBoard,
  INKS,
  isEmpty,
  STROKE_WIDTH,
  withStroke,
  type Board,
  type Stroke
} from '../../../../shared/whiteboard/board'
import { useMessages } from '../../composables/use-i18n'
import { useWhiteboardDrawing } from '../../composables/use-whiteboard-drawing'
import { useWhiteboardKeys } from '../../composables/use-whiteboard-keys'
import { useViewStore } from '../../stores/view'
import { useWhiteboardStore } from '../../stores/whiteboard'
import type { WhiteboardAction } from '../../whiteboard/keys'
import { pageKey } from '../../whiteboard/page'
import { extended, longEnough, strokePath, type Point } from '../../whiteboard/strokes'
import WhiteboardLaser from './WhiteboardLaser.vue'
import WhiteboardNotes from './WhiteboardNotes.vue'
import WhiteboardToolbar from './WhiteboardToolbar.vue'

const t = useMessages()
const store = useWhiteboardStore()
const view = useViewStore()
const surface = useTemplateRef('surface')
const notes = useTemplateRef('notes')
const color = ref<string>(INKS.red)
/** Der Strich, der gerade entsteht. */
const live = shallowRef<Omit<Stroke, 'id'>>()

const page = computed(() => pageKey(view.view, view.frontTab?.workspaceId))
const { board, change, undo, undoable } = useWhiteboardDrawing(() => page.value)

const drop = (): void => {
  live.value = undefined
}
watch([page, () => store.tool], drop, { flush: 'sync' })

function place(event: MouseEvent): Point {
  const box = surface.value?.getBoundingClientRect()
  return { x: event.clientX - (box?.left ?? 0), y: event.clientY - (box?.top ?? 0) }
}

function start(event: PointerEvent): void {
  if (event.button !== 0 || store.tool === 'laser') return
  surface.value?.setPointerCapture(event.pointerId)
  const { x, y } = place(event)
  live.value = { tool: store.tool, points: [x, y], color: color.value }
}

function move(event: PointerEvent): void {
  const stroke = live.value
  if (stroke) live.value = { ...stroke, points: extended(stroke.tool, stroke.points, place(event)) }
}

function finish(): void {
  const stroke = live.value
  drop()
  if (stroke && longEnough(stroke.points)) change(withStroke(board.value, stroke))
}

/** Was auf einer Seite beim Wechsel noch im Feld einer Notiz stand, kommt erst danach an und gehört ihr. */
const changeOn = (next: Board, at: string): void => (at === page.value ? change(next) : store.draw(at, next))

const ACTIONS: { [K in WhiteboardAction['kind']]: (action: Extract<WhiteboardAction, { kind: K }>) => void } = {
  // Esc bricht zuerst den Strich ab, den die Maus gerade zieht.
  close: () => (live.value ? drop() : store.close()),
  undo,
  tool: ({ tool }) => (store.tool = tool)
}

const focus = (): void => surface.value?.focus({ preventScroll: true })
const focused = (): boolean => !!surface.value?.contains(document.activeElement)
useWhiteboardKeys((action) => (ACTIONS[action.kind] as (action: WhiteboardAction) => void)(action), {
  blocking: () => store.blocking,
  focused
})
// Mit dem Werkzeug wechselt, wer Tasten bekommt: Der Fokus bleibt nicht in der gesperrten App oder auf einer Notiz.
watch(
  () => store.blocking,
  async () => {
    await nextTick()
    if (!focused() || document.activeElement?.closest('[role="group"]')) focus()
  }
)
let returning = false
onMounted(focus)
onBeforeUnmount(() => (returning = focused()))
onUnmounted(() => returning && store.returnFocus())
</script>

<template>
  <section
    ref="surface"
    class="whiteboard"
    :class="{ through: !store.blocking }"
    :aria-label="t.whiteboard.overApp"
    tabindex="-1"
    @pointerdown="start"
    @pointermove="move"
    @pointerup="finish"
    @pointercancel="drop"
    @dblclick="notes?.add(place($event))"
  >
    <WhiteboardNotes
      ref="notes"
      :key="page"
      :board="board"
      :page="page"
      :inert="!store.blocking"
      @change="changeOn"
      @focus-lost="focus"
    />
    <!-- Striche liegen über den Notizen, nehmen aber keine Klicks. -->
    <svg class="strokes" aria-hidden="true">
      <path
        v-for="stroke in board.strokes"
        :key="stroke.id"
        :d="strokePath(stroke)"
        :stroke="stroke.color"
        :stroke-width="STROKE_WIDTH"
      />
      <path v-if="live" :d="strokePath(live)" :stroke="live.color" :stroke-width="STROKE_WIDTH" />
    </svg>
    <WhiteboardLaser v-if="store.tool === 'laser'" />
    <WhiteboardToolbar
      v-model:tool="store.tool"
      v-model:color="color"
      :empty="isEmpty(board)"
      :undoable="undoable"
      @undo="undo"
      @clear="change(emptyBoard)"
      @close="store.close()"
    />
  </section>
</template>

<style scoped>
.whiteboard {
  position: fixed;
  inset: var(--title-bar-height) 0 0;
  z-index: 100;
  overflow: hidden;
  /* Der Rahmen zeigt, dass die App darunter gerade nicht reagiert. */
  outline: 1px solid var(--line-accent);
  outline-offset: -1px;
  cursor: crosshair;
  touch-action: none;
}

/* Klicks und Rad gehen an die App, nur die Leiste nimmt sie. */
.whiteboard.through {
  outline: 0;
  pointer-events: none;
}

.whiteboard.through .tools {
  pointer-events: auto;
}

.strokes {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.strokes path {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
