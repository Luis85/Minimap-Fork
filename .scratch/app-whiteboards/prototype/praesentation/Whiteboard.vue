<script setup lang="ts">
/**
 * Die Zeichenfläche unter der Titelzeile, durchsichtig über der App oder leer (`blank`). Solange sie da ist, gehören ihr
 * Maus und Tasten; die App darunter ist `inert`.
 */
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef } from 'vue'
import { useOverlay } from '@src/renderer/src/composables/use-overlay'
import { useWindowKey } from '@src/renderer/src/composables/use-window-key'
import {
  emptyBoard,
  INKS,
  isEmpty,
  longEnough,
  newId,
  STROKE_WIDTH,
  strokePath,
  type Board,
  type Note,
  type Tool
} from './board'
import { useTexts } from './texte'
import WhiteboardLaser from './WhiteboardLaser.vue'
import WhiteboardNote from './WhiteboardNote.vue'
import WhiteboardToolbar from './WhiteboardToolbar.vue'

const props = defineProps<{
  blank: boolean
  saved: boolean
  name: string | undefined
  startTool: Tool
  /** Nur für den Zustand „Laserpointer“: wo der Punkt ohne Maus steht. */
  startPoint?: { x: number; y: number } | undefined
}>()
const board = defineModel<Board>('board', { required: true })
const emit = defineEmits<{ save: []; close: [] }>()

const t = useTexts()
const tool = ref<Tool>(props.startTool)
const color = ref<string>(props.blank ? INKS[0] : INKS[3])
const history = shallowRef<Board[]>([])
const live = ref<number[]>()
const point = ref(props.startPoint)
/** Die neue Notiz steht erst auf dem Board, wenn sie Text hat. */
const fresh = ref<Note>()
const surface = useTemplateRef('surface')

const livePath = computed(() =>
  live.value && tool.value !== 'laser' ? strokePath({ tool: tool.value, points: live.value }) : undefined
)

function change(next: Board): void {
  history.value = [...history.value, board.value]
  board.value = next
}

function undo(): void {
  const before = history.value.at(-1)
  if (!before) return
  history.value = history.value.slice(0, -1)
  board.value = before
}

function place(event: MouseEvent): { x: number; y: number } {
  const box = surface.value?.getBoundingClientRect()
  return { x: event.clientX - (box?.left ?? 0), y: event.clientY - (box?.top ?? 0) }
}

function down(event: PointerEvent): void {
  if (event.button !== 0 || tool.value === 'laser') return
  surface.value?.setPointerCapture(event.pointerId)
  const { x, y } = place(event)
  live.value = [x, y]
}

function move(event: PointerEvent): void {
  const at = place(event)
  point.value = at
  if (!live.value) return
  // Der Pfeil kennt nur Anfang und Ende.
  live.value = tool.value === 'arrow' ? [...live.value.slice(0, 2), at.x, at.y] : [...live.value, at.x, at.y]
}

function up(): void {
  const points = live.value
  live.value = undefined
  if (!points || tool.value === 'laser' || !longEnough(points)) return
  change({
    ...board.value,
    strokes: [...board.value.strokes, { id: newId(), tool: tool.value, points, color: color.value }]
  })
}

function addNote(event: MouseEvent): void {
  live.value = undefined
  fresh.value = { id: newId(), ...place(event), text: '' }
}

function finishNote(text: string): void {
  const note = fresh.value
  fresh.value = undefined
  if (note && text) change({ ...board.value, notes: [...board.value.notes, { ...note, text }] })
}

function patchNote(id: string, patch: Partial<Note>): void {
  const old = board.value.notes.find((note) => note.id === id)
  if (!old || patch.text === old.text) return
  change({ ...board.value, notes: board.value.notes.map((note) => (note.id === id ? { ...note, ...patch } : note)) })
}

const removeNote = (id: string): void =>
  change({ ...board.value, notes: board.value.notes.filter((note) => note.id !== id) })

const KEYS: Record<string, Tool> = { l: 'laser', p: 'pen', a: 'arrow' }
const overlay = useOverlay('dialog')
useWindowKey(
  (event) => {
    // Beim Schreiben einer Notiz gehören die Tasten ihr.
    if (event.target instanceof HTMLTextAreaElement) return
    const key = event.key.toLowerCase()
    const mod = event.ctrlKey || event.metaKey
    const picked = mod ? undefined : KEYS[key]
    if (key === 'escape') {
      if (live.value) live.value = undefined
      else emit('close')
    } else if (mod && key === 'z') undo()
    else if (mod && key === 's' && props.blank) {
      if (!isEmpty(board.value)) emit('save')
    } else if (picked) tool.value = picked
    else return
    event.preventDefault()
    event.stopPropagation()
  },
  { owner: overlay, capture: true }
)

const below = document.querySelector<HTMLElement>('.app-view')
const before = document.activeElement
onMounted(() => {
  if (below) below.inert = true
  surface.value?.focus({ preventScroll: true })
})
onBeforeUnmount(() => {
  if (below) below.inert = false
  if (before instanceof HTMLElement) before.focus({ preventScroll: true })
})
</script>

<template>
  <section
    ref="surface"
    class="whiteboard"
    :class="{ blank, pointing: tool === 'laser' }"
    :aria-label="blank ? t.board : t.overApp"
    tabindex="-1"
    @pointerdown="down"
    @pointermove="move"
    @pointerup="up"
    @pointercancel="live = undefined"
    @pointerleave="point = undefined"
    @dblclick="addNote"
  >
    <WhiteboardNote
      v-for="note in board.notes"
      :key="note.id"
      :note="note"
      @text="(text) => (text ? patchNote(note.id, { text }) : removeNote(note.id))"
      @move="(x, y) => patchNote(note.id, { x, y })"
      @remove="removeNote(note.id)"
    />
    <WhiteboardNote v-if="fresh" :key="fresh.id" :note="fresh" fresh @text="finishNote" />
    <!-- Striche liegen über den Notizen, nehmen aber keine Klicks. -->
    <svg class="strokes" aria-hidden="true">
      <path
        v-for="stroke in board.strokes"
        :key="stroke.id"
        :d="strokePath(stroke)"
        :stroke="stroke.color"
        :stroke-width="STROKE_WIDTH"
      />
      <path v-if="livePath" :d="livePath" :stroke="color" :stroke-width="STROKE_WIDTH" />
    </svg>
    <WhiteboardLaser v-if="tool === 'laser'" :point="point" />
    <WhiteboardToolbar
      v-model:tool="tool"
      v-model:color="color"
      :blank="blank"
      :empty="isEmpty(board)"
      :undoable="history.length > 0"
      :saved="saved"
      :name="name"
      @undo="undo"
      @clear="change(emptyBoard())"
      @save="emit('save')"
      @close="emit('close')"
      @pointerenter="point = undefined"
      @pointermove.stop
    />
  </section>
</template>

<style scoped>
.whiteboard {
  /* Neue Tokens, beim Bau nach styles/tokens.css. */
  --note-ground: #f3e3b3;
  --note-ink: #2a2417;
  --laser: #ff3b47;
  --laser-edge: #ffd9db;

  position: fixed;
  inset: var(--title-bar-height) 0 0;
  z-index: 100;
  overflow: hidden;
  outline: 0;
  cursor: crosshair;
  touch-action: none;
}

/* Der Rahmen zeigt, dass die App darunter gerade nicht reagiert. */
.whiteboard:not(.blank) {
  border: 1px solid var(--line-accent);
}

.whiteboard.blank {
  background: var(--base);
}

.whiteboard.pointing {
  cursor: none;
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
