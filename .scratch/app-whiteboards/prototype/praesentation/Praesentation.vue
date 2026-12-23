<script setup lang="ts">
/**
 * Das echte Fenster der App mit zwei neuen Knöpfen in der Titelzeile: „Auf der App zeichnen“ (Umschalter) und „Neues
 * Whiteboard“. Beim Bau stehen sie in `TitleBarShell.vue`; hier setzt sie ein Teleport vor die Lupe, damit die App
 * unverändert bleibt.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import App from '@src/renderer/src/App.vue'
import { api } from '@src/renderer/src/app/api'
import AskDialog from '@src/renderer/src/components/dialogs/AskDialog.vue'
import type { Ask } from '@src/renderer/src/stores/editing'
import { entryPath } from '@src/shared/brands'
import { useClickdummy } from '@clickdummy/kit'
import { emptyBoard, isEmpty, toCanvas, type Board, type Tool } from './board'
import DraftIcon from './DraftIcon.vue'
import { useTexts } from './texte'
import Whiteboard from './Whiteboard.vue'
import WhiteboardSaveDialog from './WhiteboardSaveDialog.vue'
import { crowdedBoard, overAppBoard, sketchBoard } from './zustaende'

const { state, load, isOn } = useClickdummy()
const t = useTexts()

const mode = ref<'off' | 'app' | 'blank'>('off')
/** Die Zeichnung über der App bleibt beim Ausschalten erhalten. */
const overApp = shallowRef<Board>(emptyBoard())
const blank = shallowRef<Board>(emptyBoard())
const savedBoard = shallowRef<Board>()
const name = ref<string>()
const naming = ref(false)
const leaving = ref(false)
const startTool = ref<Tool>('laser')
const startPoint = ref<{ x: number; y: number }>()
/** Jede Öffnung beginnt mit eigenem Rückgängig. */
const opened = ref(0)

const saved = computed(() => savedBoard.value === blank.value)
const suggestion = (() => {
  const now = new Date()
  const two = (value: number): string => String(value).padStart(2, '0')
  const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
  return `Whiteboard ${day} ${two(now.getHours())}.${two(now.getMinutes())}`
})()

function toggleOverApp(): void {
  startTool.value = 'laser'
  startPoint.value = undefined
  mode.value = mode.value === 'app' ? 'off' : 'app'
}

function openBlank(board: Board = emptyBoard()): void {
  blank.value = board
  savedBoard.value = undefined
  name.value = undefined
  startTool.value = 'pen'
  startPoint.value = undefined
  opened.value++
  mode.value = 'blank'
}

function close(): void {
  if (mode.value === 'blank' && !saved.value && !isEmpty(blank.value)) leaving.value = true
  else mode.value = 'off'
}

/** Nach „Speichern“ in der Rückfrage schließt das Whiteboard, sonst bleibt es offen. */
let closeAfterSave = false

async function write(target: string): Promise<void> {
  naming.value = false
  const board = blank.value
  const result = await api.canvas.save({
    path: entryPath(`Whiteboards/${target}.canvas`),
    baseHash: '',
    text: toCanvas(board),
    create: true
  })
  if (result.kind !== 'saved') return
  name.value = target
  savedBoard.value = board
  if (closeAfterSave) mode.value = 'off'
  closeAfterSave = false
}

function save(): void {
  if (name.value) void write(name.value)
  else naming.value = true
}

function cancelNaming(): void {
  naming.value = false
  closeAfterSave = false
}

const ask = computed<Ask>(() => ({
  id: 1,
  message: t.question,
  choices: [
    { id: 'save', label: t.save },
    { id: 'discard', label: t.discard },
    { id: 'cancel', label: t.cancel }
  ],
  cancelId: 'cancel',
  resolve: (id: string) => {
    leaving.value = false
    if (id === 'discard') mode.value = 'off'
    if (id !== 'save') return
    closeAfterSave = true
    save()
  }
}))

// Der Platz vor der Lupe. Die Titelzeile der Umgebung lädt nach und ersetzt die erste, darum folgt ihr ein Beobachter.
const slot = document.createElement('span')
slot.style.cssText = 'display:flex;flex:none;align-items:center;gap:2px'
function placeSlot(): void {
  const search = document.querySelector<HTMLElement>('.title-bar .app-search-toggle')
  if (!search || search.previousSibling === slot) return
  search.before(slot)
  // Auf der Startseite schiebt sonst die Lupe sich selbst nach rechts.
  const alone = search.classList.contains('alone')
  slot.style.marginLeft = alone ? 'auto' : ''
  if (alone) search.style.marginLeft = '0'
}
const observer = new MutationObserver(placeSlot)
onMounted(() => {
  placeSlot()
  observer.observe(document.body, { childList: true, subtree: true })
})
onBeforeUnmount(() => observer.disconnect())

/** Die benannten Zustände des Panels. */
async function show(next: string): Promise<void> {
  leaving.value = naming.value = false
  mode.value = 'off'
  await nextTick()
  if (next === 'ueber-app' || next === 'laser') {
    const laser = next === 'laser'
    overApp.value = load ? crowdedBoard() : laser ? emptyBoard() : overAppBoard()
    startTool.value = laser ? 'laser' : 'pen'
    startPoint.value = laser ? { x: 520, y: 260 } : undefined
    mode.value = 'app'
  } else if (next !== 'app') {
    openBlank(next === 'leer' ? emptyBoard() : load ? crowdedBoard() : sketchBoard())
    naming.value = next === 'speichern'
    leaving.value = next === 'verlassen'
  }
}
watch(state, show)
onMounted(() => void show(state.value))
</script>

<template>
  <App />
  <Teleport :to="slot">
    <button
      type="button"
      class="bar-button whiteboard-toggle"
      :aria-label="t.overApp"
      :title="t.overApp"
      :aria-pressed="mode === 'app'"
      :disabled="mode === 'blank'"
      @click="toggleOverApp"
    >
      <DraftIcon name="overApp" />
    </button>
    <!-- Ohne Ordner gibt es keinen Ort zum Speichern. -->
    <button
      v-if="!isOn('startseite')"
      type="button"
      class="bar-button whiteboard-create"
      :aria-label="t.create"
      :title="t.create"
      :disabled="mode === 'blank'"
      @click="openBlank()"
    >
      <DraftIcon name="create" />
    </button>
  </Teleport>
  <Whiteboard
    v-if="mode === 'app'"
    v-model:board="overApp"
    :blank="false"
    :saved="false"
    :name="undefined"
    :start-tool="startTool"
    :start-point="startPoint"
    @close="close"
  />
  <Whiteboard
    v-else-if="mode === 'blank'"
    :key="opened"
    v-model:board="blank"
    blank
    :saved="saved"
    :name="name"
    :start-tool="startTool"
    @save="save"
    @close="close"
  />
  <WhiteboardSaveDialog v-if="naming" :suggestion="suggestion" @save="write" @close="cancelNaming" />
  <AskDialog v-if="leaving" :ask="ask" />
</template>

<style scoped>
.whiteboard-toggle[aria-pressed='true'] {
  color: var(--accent);
  background: var(--selected);
}
</style>
