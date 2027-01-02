<script setup lang="ts">
/**
 * Die Karte (C2): derselbe Baum wie die Liste, mit Chats und Pull Requests als Zetteln. Sie ersetzt die Mindmap, darum
 * liegt hier auch „Zusammenführen“. Ziehen verschiebt den Ausschnitt, zwei Finger oder die Knöpfe zoomen.
 */
import { computed, nextTick, onMounted, reactive, ref, useTemplateRef } from 'vue'
import type { Chat, Pull } from '../data'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { phaseWords, statusWords } from '../parts/words'
import { go, inProject, isPull, newId, pathTo, pullName, reply, s, swap } from '../store'

const W = 172
const H = 104
const GAP = { x: 18, y: 46 }
const box = useTemplateRef<HTMLElement>('box')
const onlyPath = ref(false)
const all = computed<(Chat | Pull)[]>(() => [...s.chats.filter(inProject), ...s.pulls.filter((pull) => inProject(pull) && !pull.planned)])
const focus = computed(() => (all.value.some((one) => one.id === s.mapFocus) ? s.mapFocus : all.value[0]?.id))
const path = computed(() => pathTo(focus.value ?? '').map(({ id }) => id))
const nodes = computed(() => {
  const visible = onlyPath.value ? all.value.filter(({ id }) => path.value.includes(id)) : all.value
  const ids = new Set(visible.map(({ id }) => id))
  const placed: { one: Chat | Pull; x: number; y: number }[] = []
  let column = 0
  const put = (one: Chat | Pull, depth: number): number => {
    const children = visible.filter((child) => child.parent === one.id)
    const spots = children.map((child) => put(child, depth + 1))
    const x = spots.length ? (spots[0]! + spots.at(-1)!) / 2 : column++ * (W + GAP.x)
    placed.push({ one, x, y: depth * (H + GAP.y) })
    return x
  }
  for (const one of visible) if (!one.parent || !ids.has(one.parent)) put(one, 0)
  return placed
})
const size = computed(() => ({ w: Math.max(0, ...nodes.value.map(({ x }) => x)) + W, h: Math.max(0, ...nodes.value.map(({ y }) => y)) + H }))
const lines = computed(() =>
  nodes.value.flatMap((child) => {
    const parent = nodes.value.find(({ one }) => one.id === child.one.parent)
    if (!parent) return []
    const [x1, y1, x2, y2] = [parent.x + W / 2, parent.y + H, child.x + W / 2, child.y]
    return [{ id: child.one.id, on: path.value.includes(child.one.id), d: `M${x1} ${y1}C${x1} ${y1 + 26} ${x2} ${y2 - 26} ${x2} ${y2}` }]
  })
)

const view = reactive({ x: 16, y: 16, k: 1 })
const fingers = new Map<number, { x: number; y: number }>()
let moved = false
function down(event: PointerEvent) {
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  moved = false
}
function pan(event: PointerEvent) {
  const old = fingers.get(event.pointerId)
  if (!old) return
  const others = [...fingers].filter(([id]) => id !== event.pointerId)
  const now = { x: event.clientX, y: event.clientY }
  const other = others[0]?.[1]
  if (other) zoom(Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(old.x - other.x, old.y - other.y)))
  else {
    view.x += now.x - old.x
    view.y += now.y - old.y
  }
  if (Math.hypot(now.x - old.x, now.y - old.y) > 3) moved = true
  fingers.set(event.pointerId, now)
}
const up = (event: PointerEvent) => fingers.delete(event.pointerId)
function zoom(by: number) {
  const next = Math.min(1.6, Math.max(0.35, view.k * by))
  const { clientWidth: w = 0, clientHeight: h = 0 } = box.value ?? {}
  view.x = w / 2 - ((w / 2 - view.x) * next) / view.k
  view.y = h / 2 - ((h / 2 - view.y) * next) / view.k
  view.k = next
}
function fit() {
  const { clientWidth: w = 0, clientHeight: h = 0 } = box.value ?? {}
  view.k = Math.min(1, (w - 24) / size.value.w, (h - 24) / size.value.h)
  view.x = (w - size.value.w * view.k) / 2
  view.y = 12
}
function center() {
  const node = nodes.value.find(({ one }) => one.id === focus.value)
  if (!node || !box.value) return
  view.k = 1
  view.x = box.value.clientWidth / 2 - node.x - W / 2
  view.y = Math.min(16, box.value.clientHeight / 2 - node.y - H / 2)
}
onMounted(center)
async function toggle() {
  onlyPath.value = !onlyPath.value
  await nextTick()
  if (onlyPath.value) fit()
  else center()
}
function tap(one: Chat | Pull) {
  if (moved) return
  if (s.mapPick && !isPull(one)) {
    s.mapPick = s.mapPick.includes(one.id) ? s.mapPick.filter((id) => id !== one.id) : [...s.mapPick, one.id]
    return
  }
  if (focus.value !== one.id) s.mapFocus = one.id
  else open(one)
}
function open(one: Chat | Pull) {
  const chat = isPull(one) ? s.chats.find(({ pull }) => pull === one.id) : one
  if (chat) go('C3', chat.id)
  else go('B2', one.id)
}
const selected = computed(() => all.value.find(({ id }) => id === focus.value))
function merge() {
  const picked = s.chats.filter(({ id }) => s.mapPick?.includes(id))
  s.mapPick = undefined
  const id = newId('idee')
  s.chats.unshift({ id, project: picked[0]!.project, title: `Konzept: ${picked[0]!.title}`, gist: `Aus ${picked.length} Gesprächen zusammengeführt`, status: 'running', provider: 'Claude', age: 'gerade eben', model: 'Opus', context: 12, idea: true, parent: picked[0]!.id, messages: [{ from: 'me', text: `Führe zusammen: ${picked.map(({ title }) => title).join(', ')}` }] })
  s.mapFocus = id
  swap('C3', id)
  reply(s.chats[0]!, 'Der Entwurf steht: Ergebnis, Entscheidungen und zwei Tickets. Eine Frage ist noch offen.', () => {
    const chat = s.chats.find((one) => one.id === id)!
    chat.status = 'needs-you'
    chat.request = { kind: 'question', text: 'Womit fangen wir an?', options: ['Adresse prüfen', 'Meldungen schreiben'] }
  })
}
</script>

<template>
  <ScreenTop title="Karte">{{ s.mapPick ? 'Chats zum Zusammenführen antippen' : `Weg über ${path.length} Zettel` }}
    <template #end><UButton v-if="!s.mapPick && s.is.canStart" color="neutral" variant="ghost" icon="i-lucide-combine" square aria-label="Zusammenführen" @click="s.mapPick = []" /></template>
  </ScreenTop>
  <UEmpty v-if="!nodes.length" class="m-auto" icon="i-lucide-workflow" title="Noch keine Zettel" description="Der erste Chat wird zur Wurzel." variant="naked" />
  <div v-else ref="box" class="relative min-h-0 flex-1 cursor-grab touch-none overflow-hidden bg-muted" @pointerdown="down" @pointermove="pan" @pointerup="up" @pointercancel="up" @pointerleave="up" @wheel.prevent="zoom($event.deltaY < 0 ? 1.1 : 0.9)">
    <div class="absolute top-0 left-0 origin-top-left" :style="{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, width: `${size.w}px`, height: `${size.h}px` }">
      <svg class="absolute inset-0 overflow-visible" :width="size.w" :height="size.h" aria-hidden="true">
        <path v-for="line in lines" :key="line.id" :d="line.d" fill="none" :stroke="line.on ? 'var(--ui-primary)' : 'var(--ui-border-accented)'" :stroke-width="line.on ? 3 : 1.5" />
      </svg>
      <button
        v-for="{ one, x, y } in nodes"
        :key="one.id"
        type="button"
        class="absolute flex flex-col gap-1 overflow-hidden rounded-xl border-2 bg-elevated px-3 py-2 text-left"
        :class="[s.mapPick?.includes(one.id) ? 'border-success' : one.id === focus ? 'border-primary' : path.includes(one.id) ? 'border-secondary-minimap border-[#4f6ea6]' : 'border-default', s.mapPick && isPull(one) && 'opacity-40']"
        :style="{ left: `${x}px`, top: `${y}px`, width: `${W}px`, height: `${H}px` }"
        :aria-pressed="s.mapPick ? s.mapPick.includes(one.id) : one.id === focus"
        @click="tap(one)"
      >
        <span class="flex items-center gap-1 text-xs text-muted"><UIcon :name="isPull(one) ? 'i-lucide-git-pull-request' : 'i-lucide-message-circle'" class="size-3.5" />{{ isPull(one) ? pullName(one) : 'Chat' }}</span>
        <span class="line-clamp-2 text-sm leading-tight font-semibold text-highlighted">{{ one.title }}</span>
        <StateWord :word="isPull(one) ? phaseWords[one.phase] : statusWords[one.status]" quiet class="mt-auto !text-xs" />
      </button>
    </div>
    <div class="absolute right-3 bottom-3 grid gap-2">
      <UButton icon="i-lucide-plus" color="neutral" variant="outline" square class="bg-default" aria-label="Vergrößern" @click="zoom(1.25)" />
      <UButton icon="i-lucide-minus" color="neutral" variant="outline" square class="bg-default" aria-label="Verkleinern" @click="zoom(0.8)" />
      <UButton icon="i-lucide-maximize" color="neutral" variant="outline" square class="bg-default" aria-label="Alles zeigen" @click="fit" />
    </div>
  </div>
  <div v-if="s.mapPick" class="grid grid-cols-[1fr_auto] gap-2 border-t border-default p-3">
    <UButton :disabled="s.mapPick.length < 1" @click="merge">{{ s.mapPick.length > 1 ? `${s.mapPick.length} zusammenführen` : 'Konzept anlegen' }}</UButton>
    <UButton color="neutral" variant="ghost" @click="s.mapPick = undefined">Abbrechen</UButton>
  </div>
  <div v-else-if="selected" class="grid gap-2 border-t border-default p-3">
    <p class="line-clamp-2"><b class="text-highlighted">{{ selected.title }}:</b> {{ selected.gist }}</p>
    <div class="flex gap-2">
      <UButton class="flex-1" @click="open(selected)">Öffnen</UButton>
      <UButton color="neutral" variant="outline" @click="toggle">{{ onlyPath ? 'Alle Zweige' : 'Nur Pfad' }}</UButton>
      <UButton color="neutral" variant="outline" @click="go('C6', selected.id)">Pfad</UButton>
    </div>
  </div>
</template>
