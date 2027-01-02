<script setup lang="ts">
/** Dieselbe Zettelfolge frei bewegen. Nur die Kamera verschiebt sich, die Herkunft bleibt unverändert. */
import { computed, ref, onMounted, onUnmounted, watch, useTemplateRef } from 'vue'
import { Minus, Plus, Maximize2, LocateFixed, MessageSquare, GitPullRequest, Link2 } from '@lucide/vue'
import { height, width, layout, type Note } from './baum'

const props = defineProps<{ notes: Note[]; selected: string; route: string[]; links: string[]; focused: boolean }>()
const emit = defineEmits<{ open: [note: Note] }>()
const map = computed(() => layout(props.notes))
const frame = useTemplateRef('frame')
const zoom = ref(1),
  x = ref(0),
  y = ref(0)
const dragging = ref(false)
const short: Record<string, string> = {
  start: 'Unterwegs',
  '372': 'Remote',
  '384': 'Server',
  '385': 'PR-Stack',
  '388': 'Inbox',
  '386': 'Sitemap',
  chat1: 'Navigation',
  chat2: 'Kopplung',
  chat3: 'Duplikate',
  chat4: 'Verweise'
}
const transform = computed(() => ({
  transform: 'translate(' + x.value + 'px,' + y.value + 'px) scale(' + zoom.value + ')'
}))
function center(id = props.selected) {
  const el = frame.value,
    box = map.value.boxes.get(id)
  if (!el || !box) return
  zoom.value = el.clientWidth < 540 ? 0.86 : 1
  const z = zoom.value
  x.value = el.clientWidth / 2 - (box.x + width / 2) * z
  const room = el.clientHeight - (el.clientWidth < 540 ? 122 : 84)
  if (box.y * z + height * z < room - 42) {
    y.value = 24
    return
  }
  y.value = Math.min(
    Math.max(28, (room - map.value.h * z) / 2),
    Math.max(room - map.value.h * z - 12, room / 2 - (box.y + height / 2) * z)
  )
}
function fit() {
  const el = frame.value
  if (!el) return
  const controls = el.clientWidth < 540 ? 116 : 72
  zoom.value = Math.min(1, (el.clientWidth - 28) / map.value.w, (el.clientHeight - controls - 24) / map.value.h)
  x.value = (el.clientWidth - map.value.w * zoom.value) / 2
  y.value = (el.clientHeight - controls - map.value.h * zoom.value) / 2
}
function scale(factor: number, cx?: number, cy?: number) {
  const el = frame.value!
  const left = cx ?? el.clientWidth / 2,
    top = cy ?? el.clientHeight / 2
  const old = zoom.value
  zoom.value = Math.min(1.7, Math.max(Math.min(old, 0.2), old * factor))
  x.value = left - ((left - x.value) * zoom.value) / old
  y.value = top - ((top - y.value) * zoom.value) / old
}
function wheel(e: WheelEvent) {
  const rect = frame.value!.getBoundingClientRect()
  scale(Math.exp(-e.deltaY * 0.002), e.clientX - rect.left, e.clientY - rect.top)
}
const fingers = new Map<number, { x: number; y: number }>()
let moved = 0
function down(e: PointerEvent) {
  if (e.button !== 0) return
  if (!fingers.size) moved = 0
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (fingers.size > 1) moved = 20
  if (e.target instanceof Element) e.target.setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  const prev = fingers.get(e.pointerId)
  if (!prev) return
  const dx = e.clientX - prev.x,
    dy = e.clientY - prev.y
  const next = { x: e.clientX, y: e.clientY }
  fingers.set(e.pointerId, next)
  moved += Math.hypot(dx, dy)
  if (moved < 5) return
  dragging.value = true
  const other = [...fingers.values()].find((f) => f !== next)
  if (other) {
    const rect = frame.value!.getBoundingClientRect()
    const old = Math.hypot(prev.x - other.x, prev.y - other.y)
    if (old > 0) scale(Math.hypot(next.x - other.x, next.y - other.y) / old, other.x - rect.left, other.y - rect.top)
  } else {
    x.value += dx
    y.value += dy
  }
}
function end(e: PointerEvent) {
  fingers.delete(e.pointerId)
  if (!fingers.size) dragging.value = false
}
function activate(e: MouseEvent, n: Note) {
  if (e.detail && moved > 5) return
  emit('open', n)
}
function keyboard(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') x.value -= 65
  else if (e.key === 'ArrowLeft') x.value += 65
  else if (e.key === 'ArrowUp') y.value += 65
  else if (e.key === 'ArrowDown') y.value -= 65
  else if (e.key === '+') scale(1.2)
  else if (e.key === '-') scale(1 / 1.2)
  else return
  e.preventDefault()
}
const lines = computed(() =>
  props.notes
    .flatMap((n) => {
      const a = map.value.boxes.get(n.parent ?? ''),
        b = map.value.boxes.get(n.id)
      if (!a || !b) return []
      const start = a.x + width / 2,
        finish = b.x + width / 2,
        top = a.y + height
      const sign = Math.sign(finish - start)
      const d =
        sign === 0
          ? 'M' + start + ' ' + top + ' V' + b.y
          : 'M' +
            start +
            ' ' +
            top +
            ' v10 q0 16 ' +
            sign * 16 +
            ' 16 H' +
            (finish - sign * 16) +
            ' q' +
            sign * 16 +
            ' 0 ' +
            sign * 16 +
            ' 16 V' +
            b.y
      return [{ id: n.id, d, lit: props.route.includes(n.id) }]
    })
    .sort((a, b) => Number(a.lit) - Number(b.lit))
)
const recenter = () => (props.focused ? fit() : center())
onMounted(() => {
  recenter()
  window.addEventListener('resize', recenter)
})
onUnmounted(() => window.removeEventListener('resize', recenter))
watch(() => [props.selected, props.notes.length, props.focused], recenter)
defineExpose({ center: recenter })
</script>
<template>
  <div class="workspace" :class="{ focused }" :style="{ '--zoom': zoom }">
    <div
      ref="frame"
      class="viewport"
      :class="{ dragging }"
      @wheel.prevent="wheel"
      @pointerdown="down"
      @pointermove="move"
      @pointerup="end"
      @pointercancel="end"
      @keydown="keyboard"
    >
      <div class="sheet" :style="transform">
        <svg :width="map.w" :height="map.h" aria-hidden="true">
          <path v-for="line in lines" :key="line.id" :d="line.d" :class="{ lit: line.lit }" />
        </svg>
        <button
          v-for="{ note, x: cx, y: cy } in map.boxes.values()"
          :key="note.id"
          class="card"
          :class="{
            active: note.id === selected,
            route: route.includes(note.id),
            small: zoom < 0.8,
            tiny: zoom < 0.51,
            mini: zoom < 0.38
          }"
          :aria-label="
            [
              note.branch ? 'PR #' + note.id + ' · Entwurf' : note.parent ? 'Chat' : 'Erster Chat',
              note.title,
              note.thought
            ].join(' · ')
          "
          :aria-current="note.id === selected ? 'location' : undefined"
          :style="{
            left: cx + 'px',
            top: cy + 'px',
            width: focused && zoom < 0.8 ? undefined : width + 'px',
            height: height + 'px'
          }"
          @focus="($event.target as HTMLElement).matches(':focus-visible') && center(note.id)"
          @click="activate($event, note)"
        >
          <span class="tag"
            ><GitPullRequest v-if="note.branch" /><MessageSquare v-else />
            {{ note.branch ? '#' + note.id : note.parent ? 'Chat' : 'Erster Chat' }}
            <span v-if="note.branch && zoom >= 0.51">Entwurf</span>
            <span v-if="route.includes(note.id)" class="rank">{{ route.indexOf(note.id) + 1 }}</span>
            <Link2 v-else-if="links.includes(note.id)" class="linked" aria-label="Mit Querverweis" />
          </span>
          <strong>{{
            focused && zoom < 0.38 && note.branch
              ? '#' + note.id + ' · ' + note.title
              : !focused && zoom < 0.51
                ? (short[note.id] ?? note.title)
                : note.title
          }}</strong>
          <span class="thought">{{ note.thought }}</span>
        </button>
      </div>
    </div>
    <div class="tools">
      <button aria-label="Verkleinern" @click="scale(1 / 1.25)"><Minus /></button>
      <button aria-label="Originalgröße" @click="scale(1 / zoom)">{{ Math.round(zoom * 100) }} %</button>
      <button aria-label="Vergrößern" @click="scale(1.25)"><Plus /></button>
      <button aria-label="Alles zeigen" title="Alles zeigen" @click="fit"><Maximize2 /></button>
      <button aria-label="Zur Auswahl" title="Zur Auswahl" @click="center()"><LocateFixed /></button>
    </div>
  </div>
</template>
<style scoped>
.workspace {
  position: relative;
  min-height: 0;
  flex: 1;
}
.viewport {
  position: absolute;
  inset: 0;
  overflow: clip;
  touch-action: none;
  cursor: grab;
  user-select: none;
  background: radial-gradient(var(--line) 0.9px, transparent 1px) 0 0/22px 22px;
}
.sheet {
  position: absolute;
  transform-origin: 0 0;
}
.sheet > svg {
  display: block;
  overflow: visible;
}
path {
  fill: none;
  stroke: var(--line-hover);
  stroke-width: 2;
}
path.lit {
  stroke: var(--accent);
  stroke-width: 3;
}
.card {
  position: absolute;
  display: flex;
  flex-direction: column;
  gap: 7px;
  align-items: stretch;
  padding: 13px 15px;
  text-align: left;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
  cursor: pointer;
  color: var(--text);
  font: inherit;
}
.card.route {
  border-color: var(--line-accent);
}
.card.active {
  background: var(--selected);
  border: 2px solid var(--accent);
  padding: 12px 14px;
}
.card:not(.active):hover {
  background: var(--hover);
  border-color: var(--accent);
}
.card * {
  pointer-events: none;
}
.dragging,
.dragging .card {
  cursor: grabbing;
}
.tag {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--muted);
  font-size: var(--text-m);
}
.tag span {
  padding-left: 6px;
  border-left: 1px solid var(--line-strong);
}
.card .tag .rank {
  display: grid;
  place-items: center;
  margin-left: auto;
  width: 1.55em;
  height: 1.55em;
  padding: 0;
  border: 1px solid var(--line-accent);
  border-radius: 50%;
  font-weight: 600;
  line-height: 1;
  flex: none;
}
.card.active .tag .rank {
  background: var(--primary-fill);
  color: var(--on-primary);
}
.tiny .tag .rank {
  font-size: 0.87em;
}
.tiny .tag {
  gap: 4px;
}
.route .tag {
  color: var(--accent);
}
.tag svg {
  width: 16px;
  height: 16px;
}
.linked {
  margin-left: auto;
}
strong {
  font-size: var(--text-l);
  line-height: 21px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.thought {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow-wrap: anywhere;
  line-height: 18px;
  font-size: var(--text-base);
  color: var(--muted);
}
.small {
  justify-content: center;
  gap: 10px;
}
.small .thought {
  display: none;
}
.small .tag {
  font-size: 21px;
}
.small .tag svg {
  width: 24px;
  height: 24px;
}
.small strong {
  font-size: 24px;
  line-height: 1.15;
  display: -webkit-box;
  white-space: normal;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow-wrap: anywhere;
}
.tiny {
  border-radius: var(--radius-xl);
  border-width: 3px;
  gap: 4px;
}
.tiny .tag {
  font-size: 30px;
}
.tiny .tag svg {
  width: 32px;
  height: 32px;
}
.tiny .linked {
  display: none;
}
.tiny strong {
  font-size: 32px;
  line-height: 1.2;
  white-space: nowrap;
  display: block;
}
.tiny.active {
  border-width: 5px;
}
.focused .card.small {
  width: calc(min(76vw, 290px) / var(--zoom));
  transform: translateX(calc(123px - 50%));
  border-radius: calc(12px / var(--zoom));
  padding: 0 calc(12px / var(--zoom));
  gap: calc(3px / var(--zoom));
}
.focused .small strong {
  display: block;
  font-size: calc(15px / var(--zoom));
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.focused .small .tag {
  font-size: calc(12px / var(--zoom));
  gap: calc(5px / var(--zoom));
}
.focused .small .tag svg {
  width: calc(14px / var(--zoom));
  height: calc(14px / var(--zoom));
}
.focused .small .tag .rank {
  font-size: inherit;
}
.focused .card.mini .tag {
  display: none;
}
.focused .card.mini strong {
  font-size: min(46px, calc(14px / var(--zoom)));
}
.tools {
  position: absolute;
  bottom: calc(16px + env(safe-area-inset-bottom));
  left: 18px;
  display: flex;
  gap: 2px;
  align-items: center;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-xl);
  padding: 2px;
}
.tools button {
  min-width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  background: transparent;
  color: var(--text);
  border: 0;
  border-radius: var(--radius-round);
  font: inherit;
  white-space: nowrap;
  cursor: pointer;
}
.tools svg {
  width: 18px;
}
.tools button:hover {
  background: var(--hover);
}
@media (min-width: 601px) {
  .tools {
    top: 12px;
    bottom: auto;
  }
}
@media (max-width: 600px) {
  .tools {
    bottom: calc(56px + env(safe-area-inset-bottom));
    left: 50%;
    transform: translateX(-50%);
  }
}
</style>
