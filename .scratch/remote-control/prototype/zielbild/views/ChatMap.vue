<script setup lang="ts">
/**
 * Die Karte (C2): derselbe Baum wie die Liste, mit Chats und Pull Requests als Zetteln. Sie ersetzt die Mindmap, darum
 * liegt hier auch „Zusammenführen“. Ziehen verschiebt den Ausschnitt, zwei Finger oder die Knöpfe zoomen.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef, watch } from 'vue'
import { providerFor, type Chat, type Pull } from '../data'
import ScreenDock from '../../../../../src/renderer/src/phone/components/frame/ScreenDock.vue'
import BottomSheet from '../parts/BottomSheet.vue'
import ScreenTop from '../parts/ScreenTop.vue'
import StateWord from '../parts/StateWord.vue'
import { firstChat, revision as studio } from '../first-project'
import { chatWord, pullWord } from '../parts/words'
import {
  addressIdea,
  canReadChat,
  chatOf,
  chatOfPull,
  go,
  inProject,
  isPull,
  newId,
  openTree,
  pathTo,
  pullName,
  pullOf,
  referencesFor,
  reply,
  s,
  treeOrder,
  visiblePull
} from '../store'

// Die Sonderfläche hat eigene Koordinaten. Zettel wachsen mit der Standardschrift wie ihr Inhalt.
const typeScale = Math.max(1, Number.parseFloat(getComputedStyle(document.documentElement).fontSize) / 16)
const box = useTemplateRef<HTMLElement>('box')
const onlyPath = ref(false)
const all = computed<(Chat | Pull)[]>(() => [
  ...s.chats.filter((one) => inProject(one) && canReadChat(one)),
  ...s.pulls.filter((one) => inProject(one) && visiblePull(one))
])
// Im ersten Projekt passt ein kurzer, unverzweigter Weg ganz aufs Handy. Die Vorschau zeigt weiterhin den vollen Titel.
const layout = computed(() => all.value.map((one) => one.id).join('/'))
const shape = computed(() => {
  const count = all.value.length
  const chain = !!s.first && count > 1 && count <= 4 && all.value.some((one) => pathTo(one.id).length === count)
  const w = Math.round((chain ? (count === 4 ? 66 : 80) : 150) * typeScale)
  const h = Math.round((chain ? 76 : 106) * typeScale)
  return { chain, w, h, stride: w + (chain && count !== 4 ? 22 : 12), minimum: Math.max(0.44, 44 / Math.min(w, h)) }
})
function marker(one: Chat | Pull) {
  if (isPull(one)) return { name: 'PR ' + pullName(one), icon: pullWord(one).icon }
  if (one.id === firstChat) return { name: 'Idee', icon: 'i-lucide-lightbulb' }
  if (one.id === studio.value?.chat) return { name: 'Studio', icon: 'i-lucide-panels-top-left' }
  return { name: 'Chat', icon: 'i-lucide-message-circle' }
}
const archived = (one: Chat | Pull) => !isPull(one) && one.archived
const muted = (one: Chat | Pull) => !isPull(one) && (one.archived || one.status === 'ended')
const stateOf = (one: Chat | Pull) => (isPull(one) ? pullWord(one) : chatWord(one))
const numberOf = (one: Chat | Pull) => {
  const link = !isPull(one) && muted(one) && pullOf(one.pull)
  return link && visiblePull(link) ? ' · ' + pullName(link) : ''
}
const focus = computed(() => (all.value.some((one) => one.id === s.mapFocus) ? s.mapFocus : all.value[0]?.id))
const path = computed(() => new Set(pathTo(focus.value ?? '').map(({ id }) => id)))
const visible = computed(() => (onlyPath.value ? all.value.filter(({ id }) => path.value.has(id)) : all.value))
// Eine fehlende Station unterbricht den Pfad. Ihre Kinder beginnen jeweils einen sichtbaren Baum.
const family = computed(() => {
  const ids = new Set(visible.value.map((one) => one.id))
  const groups = new Map<string | undefined, (Chat | Pull)[]>()
  for (const one of visible.value) {
    const parent = one.parent && ids.has(one.parent) ? one.parent : undefined
    const children = groups.get(parent)
    if (children) children.push(one)
    else groups.set(parent, [one])
  }
  return groups
})
const roots = computed(() => family.value.get(undefined) ?? [])
/** Jede Ebene ist um die Wurzel zentriert. Viele Enkel schieben die Kinder auf dem Handy nicht aus dem Bild. */
const nodes = computed(() => {
  const placed: { one: Chat | Pull; x: number; y: number; tree: string }[] = []
  const { chain, stride, h } = shape.value
  let origin = 0
  for (const root of roots.value) {
    const rows: (Chat | Pull)[][] = [[root]]
    for (const row of rows) {
      const children = row.flatMap((parent) => family.value.get(parent.id) ?? [])
      if (children.length) rows.push(children)
    }
    const width = Math.max(...rows.map((row) => row.length)) * stride
    for (const [level, row] of rows.entries()) {
      const left = origin + (width - row.length * stride) / 2
      row.forEach((one, index) =>
        placed.push({ one, tree: root.id, x: chain ? level * stride : left + index * stride, y: chain ? 0 : level * (h + 34) })
      )
    }
    origin += width + 96
  }
  return placed
})
const positions = computed(() => new Map(nodes.value.map((node) => [node.one.id, node])))
const active = computed(() => positions.value.get(focus.value ?? ''))
const trees = computed(() => (onlyPath.value || s.mapPick ? roots.value.map((one) => one.id) : treeOrder(roots.value)))
const tree = computed(() => trees.value.indexOf(active.value?.tree ?? ''))
const subtitle = computed(() => {
  if (s.mapPick) return 'Chats auswählen'
  if (onlyPath.value) return 'Gefiltert'
  if (!nodes.value.length) return 'Keine Chats'
  if (trees.value.length > 1) return 'Baum ' + (tree.value + 1) + ' von ' + trees.value.length
  if (nodes.value.length === 1) return '1 Station'
  const kept = visible.value.filter(archived).length
  if (!kept) return nodes.value.length + ' Stationen'
  const chats = visible.value.filter((one) => !isPull(one)).length
  return chats + (chats === 1 ? ' Chat' : ' Chats') + ' · ' + kept + ' im Archiv'
})
const size = computed(() => ({
  w: Math.max(0, ...nodes.value.map(({ x }) => x)) + shape.value.w,
  h: Math.max(0, ...nodes.value.map(({ y }) => y)) + shape.value.h
}))
const lines = computed(() =>
  nodes.value.flatMap((child) => {
    const { w: W, h: H, chain } = shape.value
    const parent = child.one.parent && positions.value.get(child.one.parent)
    if (!parent) return []
    if (chain) return [{ id: child.one.id, on: path.value.has(child.one.id), d: `M${parent.x + W} ${H / 2} H${child.x}` }]
    const [x1, y1, x2, y2] = [parent.x + W / 2, parent.y + H, child.x + W / 2, child.y]
    return [{ id: child.one.id, on: path.value.has(child.one.id), d: `M${x1} ${y1}C${x1} ${y1 + 26} ${x2} ${y2 - 26} ${x2} ${y2}` }]
  })
)

/** Gepunktete Querverweise ergänzen nur die Wahl. Die senkrechte Herkunft bleibt eindeutig. */
const connections = computed(() => {
  if (onlyPath.value || s.mapPick) return []
  const { w: W, h: H } = shape.value
  const current = active.value
  if (!current) return []
  return referencesFor([current.one]).flatMap((other) => {
    const from = positions.value.get(other.id)
    if (!from) return []
    const x1 = from.x + W / 2,
      y1 = from.y + H / 2,
      x2 = current.x + W / 2,
      y2 = current.y + H / 2
    return [{ id: other.id, d: `M${x1} ${y1} C${x1} ${y1 + H},${x2} ${y2 + H},${x2} ${y2}` }]
  })
})
const view = reactive({ x: 16, y: 16, k: 1 })
const fingers = new Map<number, { x: number; y: number }>()
let moved = false
let start = { x: 0, y: 0 }
function down(event: PointerEvent) {
  const target = event.target as Element
  const area = target.closest('button') ?? box.value
  area?.setPointerCapture(event.pointerId)
  start = { x: event.clientX, y: event.clientY }
  fingers.set(event.pointerId, start)
  moved = fingers.size > 1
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
  if (Math.hypot(now.x - start.x, now.y - start.y) > 6) moved = true
  fingers.set(event.pointerId, now)
}
const up = (event: PointerEvent) => fingers.delete(event.pointerId)
function zoom(by: number) {
  const next = Math.min(1.6, Math.max(shape.value.minimum, view.k * by))
  const { clientWidth: w = 0, clientHeight: h = 0 } = box.value ?? {}
  view.x = w / 2 - ((w / 2 - view.x) * next) / view.k
  view.y = h / 2 - ((h / 2 - view.y) * next) / view.k
  view.k = next
}
function fit() {
  const { clientWidth: w = 0, clientHeight: h = 0 } = box.value ?? {}
  view.k = Math.max(shape.value.minimum, Math.min(1, (w - 24) / size.value.w, (h - 24) / size.value.h))
  view.x = (w - size.value.w * view.k) / 2
  view.y = shape.value.chain ? (h - size.value.h * view.k) / 2 : 12
}
function center(id: string | undefined = focus.value) {
  const { w: W, h: H, chain } = shape.value
  const node = positions.value.get(id ?? '')
  if (!node || !box.value) return
  const { clientWidth: width, clientHeight: height } = box.value
  if (chain && size.value.w <= width - 16) {
    view.k = 1
    view.x = (width - size.value.w) / 2
    view.y = (height - H) / 2
    return
  }
  // Die Wahl bleibt lesbar. Für den Überblick verkleinert man bei Bedarf selbst.
  view.k = 1
  view.x = (width - W) / 2 - node.x
  view.y = node.y || nodes.value.length === 1 ? (height - H) / 2 - node.y : 10
}
function reveal(event: FocusEvent, id: string) {
  const button = event.currentTarget as HTMLButtonElement
  if (!box.value || !button.matches(':focus-visible')) return
  const card = button.getBoundingClientRect()
  const area = box.value.getBoundingClientRect()
  if (card.top < area.top || card.left < area.left || card.right > area.right || card.bottom > area.bottom) center(id)
}
function changeTree(direction: number) {
  const id = trees.value[tree.value + direction]
  if (!id) return
  if (!positions.value.has(id)) openTree(id)
  s.mapFocus = id
  center()
}
onMounted(() => {
  if (focus.value) s.mapFocus = focus.value
  if (s.mapView && s.mapView.focus === focus.value && s.mapView.layout === layout.value) {
    const { x, y, k, only } = s.mapView
    Object.assign(view, { x, y, k })
    onlyPath.value = only
  } else center()
})
watch(
  layout,
  () => {
    if (onlyPath.value) fit()
    else center()
  },
  { flush: 'post' }
)
const project = s.project
const revision = s.revision
onBeforeUnmount(() => {
  if (focus.value && project === s.project && revision === s.revision && s.mapFocus === focus.value) {
    s.mapView = { ...view, only: onlyPath.value, focus: focus.value, layout: layout.value }
  }
})
async function toggle() {
  onlyPath.value = !onlyPath.value
  await nextTick()
  if (onlyPath.value) fit()
  else center()
}
function tap(one: Chat | Pull, event: MouseEvent) {
  if (event.detail > 0 && moved) return
  if (s.mapPick && (isPull(one) || archived(one))) return
  if (s.mapPick && !isPull(one)) {
    s.mapPick = s.mapPick.includes(one.id) ? s.mapPick.filter((id) => id !== one.id) : [...s.mapPick, one.id]
    return
  }
  if (focus.value !== one.id) s.mapFocus = one.id
  else open(one)
}
const linkedChat = (one: Chat | Pull) => (isPull(one) ? chatOfPull(one.id) : one)
function open(one: Chat | Pull) {
  const chat = linkedChat(one)
  if (chat) go('C3', chat.id)
  else go('B2', one.id)
}
const selected = computed(() => active.value?.one)
const inspect = ref(false)
const selection = computed(() =>
  (s.mapPick ?? []).map(chatOf).filter((one): one is Chat => !!one && !one.archived && inProject(one))
)
function remove(id: string) {
  s.mapPick = s.mapPick?.filter((item) => item !== id)
  if (!selection.value.length) inspect.value = false
}
function merge() {
  const picked = selection.value
  if (!picked[0] || !s.is.canStart || s.is.offline) return
  s.mapPick = undefined
  const id = newId('idee')
  s.chats.unshift({
    id,
    project: picked[0]!.project,
    title: `Konzept: ${picked[0]!.title}`,
    gist: picked.length === 1 ? picked[0]!.gist : `Aus ${picked.length} Gesprächen zusammengeführt`,
    status: 'running',
    provider: providerFor(s.defaults.model),
    age: 'gerade eben',
    model: s.defaults.model,
    context: 12,
    idea: true,
    parent: picked[0]!.id,
    references: picked.slice(1).map((one) => one.id),
    messages: [
      {
        from: 'me',
        text:
          picked.length === 1
            ? 'Erstelle ein Konzept aus „' + picked[0]!.title + '“.'
            : `Führe zusammen: ${picked.map(({ title }) => title).join(', ')}`
      }
    ]
  })
  s.mapFocus = id
  go('C3', id)
  reply(s.chats[0]!, 'Der Entwurf steht: Ergebnis, Entscheidungen und zwei Tickets. Eine Frage ist noch offen.', () => {
    const chat = s.chats.find((one) => one.id === id)
    if (!chat) return
    chat.status = 'needs-you'
    chat.request = {
      kind: 'question',
      text: 'Womit fangen wir an?',
      options: addressIdea(chat) ? ['Adresse prüfen', 'Meldungen schreiben'] : ['Ziel klären', 'Prüfung planen']
    }
  })
}
</script>

<template>
  <ScreenTop title="Karte" class="map-top">
    {{ subtitle }}
    <template #end>
      <UButton
        v-if="!s.mapPick && nodes.length"
        :aria-pressed="onlyPath"
        :color="onlyPath ? 'primary' : 'neutral'"
        :variant="onlyPath ? 'soft' : 'ghost'"
        :icon="onlyPath ? 'i-lucide-check' : 'i-lucide-list-filter'"
        class="px-2"
        @click="toggle"
        >Nur Pfad</UButton
      >
      <UButton
        v-if="!s.mapPick && s.is.canStart"
        color="neutral"
        variant="ghost"
        icon="i-lucide-combine"
        square
        aria-label="Zusammenführen"
        @click="s.mapPick = []"
    /></template>
  </ScreenTop>
  <UEmpty
    v-if="!nodes.length"
    class="m-auto"
    icon="i-lucide-workflow"
    title="Noch keine Zettel"
    description="Der erste Chat wird zur Wurzel."
    :actions="s.first?.blank ? [{ label: 'Ersten Chat öffnen', onClick: () => go('C3', s.first?.blank?.id) }] : undefined"
    variant="naked"
  />
  <div
    v-else
    ref="box"
    class="relative min-h-0 flex-1 cursor-grab touch-none overflow-clip bg-muted"
    @pointerdown="down"
    @pointermove="pan"
    @pointerup="up"
    @pointercancel="up"
    @pointerleave="up"
    @wheel.prevent="zoom($event.deltaY < 0 ? 1.1 : 0.9)"
  >
    <div
      class="absolute top-0 left-0 origin-top-left"
      :style="{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, width: `${size.w}px`, height: `${size.h}px` }"
    >
      <svg class="absolute inset-0 overflow-visible" :width="size.w" :height="size.h" aria-hidden="true">
        <path
          v-for="link in connections"
          :key="link.id"
          :d="link.d"
          fill="none"
          stroke="var(--ui-text-muted)"
          stroke-width="2"
          stroke-dasharray="3 5"
        />
        <path
          v-for="line in lines"
          :key="line.id"
          :d="line.d"
          fill="none"
          :stroke="line.on ? 'var(--ui-primary)' : 'var(--ui-border-accented)'"
          :stroke-width="line.on ? 3 : 1.5"
        />
      </svg>
      <button
        v-for="{ one, x, y } in nodes"
        :key="one.id"
        type="button"
        class="absolute flex flex-col gap-1 overflow-hidden rounded-xl border-2 bg-elevated px-2 py-2 text-left"
        :class="[
          shape.chain && 'justify-center items-center !px-0.5',
          s.mapPick?.includes(one.id)
            ? 'border-success'
            : one.id === focus
              ? 'border-primary'
              : path.has(one.id)
                ? 'border-sky-minimap-600'
                : 'border-default',
          muted(one) && 'text-muted !bg-muted',
          s.mapPick && isPull(one) && 'opacity-50'
        ]"
        :style="{ left: `${x}px`, top: `${y}px`, width: `${shape.w}px`, height: `${shape.h}px` }"
        :disabled="!!s.mapPick && (isPull(one) || !!archived(one))"
        :aria-label="
          shape.chain
            ? [marker(one).name, one.title, stateOf(one).label].join(' ')
            : view.k < 0.8
              ? [isPull(one) ? pullName(one) : 'Chat' + numberOf(one), one.title, stateOf(one).label].join(' ')
              : undefined
        "
        :aria-pressed="s.mapPick ? s.mapPick.includes(one.id) : one.id === focus"
        @focus="reveal($event, one.id)"
        @click="tap(one, $event)"
      >
        <UIcon v-if="s.mapPick?.includes(one.id)" name="i-lucide-circle-check" class="absolute right-2 top-1 size-5 text-success" />
        <template v-if="shape.chain && view.k >= 0.8">
          <UIcon :name="marker(one).icon" class="size-6 shrink-0" :class="one.id === focus ? 'text-primary' : 'text-muted'" />
          <span class="text-sm font-semibold text-highlighted">{{ marker(one).name }}</span>
        </template>
        <template v-else-if="view.k >= 0.8">
          <span class="flex items-center gap-1 text-xs text-muted"
            ><UIcon :name="isPull(one) ? 'i-lucide-git-pull-request' : 'i-lucide-message-circle'" class="size-3.5" />{{
              isPull(one) ? pullName(one) : 'Chat' + numberOf(one)
            }}</span
          >
          <span class="line-clamp-2 text-sm leading-tight font-semibold" :class="!muted(one) && 'text-highlighted'">{{
            one.title
          }}</span>
          <StateWord :word="stateOf(one)" quiet class="mt-auto !text-xs" />
        </template>
        <UIcon
          v-else
          :name="
            muted(one)
              ? stateOf(one).icon
              : shape.chain
                ? marker(one).icon
                : isPull(one)
                  ? 'i-lucide-git-pull-request'
                  : 'i-lucide-message-circle'
          "
          class="m-auto size-10 text-muted"
        />
      </button>
    </div>
  </div>
  <div v-if="nodes.length" class="relative z-10 flex shrink-0 flex-wrap items-center justify-between bg-muted px-2">
    <div v-if="trees.length > 1" class="flex gap-1">
      <UButton
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        square
        :disabled="!tree"
        aria-label="Voriger Baum"
        @click="changeTree(-1)"
      />
      <UButton
        icon="i-lucide-arrow-right"
        color="neutral"
        variant="ghost"
        square
        :disabled="tree + 1 >= trees.length"
        aria-label="Nächster Baum"
        @click="changeTree(1)"
      />
    </div>
    <div class="flex items-center gap-1" :class="trees.length <= 1 && 'mx-auto'">
      <UButton icon="i-lucide-minus" color="neutral" variant="ghost" square aria-label="Verkleinern" @click="zoom(0.8)" />
      <span class="text-sm text-muted">{{ Math.round(view.k * 100) }} %</span>
      <UButton icon="i-lucide-plus" color="neutral" variant="ghost" square aria-label="Vergrößern" @click="zoom(1.25)" />
      <UButton icon="i-lucide-maximize" color="neutral" variant="ghost" square aria-label="Auswahl zentrieren" @click="center()" />
    </div>
  </div>
  <div v-if="s.mapPick" class="grid grid-cols-[1fr_auto] gap-2 border-t border-default p-3">
    <UButton
      v-if="selection.length"
      color="neutral"
      variant="ghost"
      class="col-span-full"
      icon="i-lucide-list-checks"
      @click="inspect = true"
      >Auswahl prüfen · {{ selection.length }}</UButton
    >
    <p v-else class="col-span-full text-sm text-muted">Wähle mindestens einen Chat auf der Karte.</p>
    <UButton :disabled="!selection.length || !s.is.canStart || s.is.offline" @click="merge">{{
      selection.length > 1 ? `${selection.length} zusammenführen` : 'Konzept anlegen'
    }}</UButton>
    <p v-if="all.some(archived)" class="col-span-full text-sm text-muted">Archivierte Chats zuerst wiederherstellen.</p>
    <BottomSheet v-model:open="inspect" title="Gewählte Chats">
      <ul class="divide-y divide-default">
        <li v-for="(one, index) in selection" :key="one.id" class="flex items-center justify-between gap-2">
          <span><span class="block text-sm text-muted">{{ index ? 'Weitere Quelle' : 'Ursprung' }}</span>{{ one.title }}</span>
          <UButton
            color="neutral"
            variant="ghost"
            square
            icon="i-lucide-x"
            :aria-label="one.title + ' aus Auswahl entfernen'"
            @click="remove(one.id)"
          />
        </li>
      </ul>
    </BottomSheet>
    <UButton color="neutral" variant="ghost" @click="s.mapPick = undefined">Abbrechen</UButton>
  </div>
  <template v-else-if="selected">
    <div class="grid border-t border-default px-3 pt-3">
      <div aria-live="polite" role="region" aria-label="Gewählte Station" tabindex="0" class="map-preview max-h-24 overflow-y-auto">
        <div class="flex flex-wrap items-center gap-x-2 text-sm text-muted">
          {{ isPull(selected) ? 'PR ' + pullName(selected) : 'Chat' + numberOf(selected) }}
          <StateWord :word="stateOf(selected)" quiet />
        </div>
        <b class="text-highlighted wrap-anywhere">{{ selected.title }}</b>
        <p v-if="selected.gist !== selected.title" class="text-sm wrap-anywhere">{{ selected.gist }}</p>
        <p v-if="connections.length" class="text-sm text-muted">
          {{ connections.length === 1 ? '1 weitere Quelle' : connections.length + ' weitere Quellen' }} im Pfad
        </p>
      </div>
    </div>
    <ScreenDock class="map-actions bg-default">
      <UButton class="flex-1 px-2" @click="open(selected)">{{
        archived(selected) ? 'Verlauf lesen' : linkedChat(selected) ? 'Chat öffnen' : 'PR öffnen'
      }}</UButton>
      <UButton color="neutral" variant="outline" icon="i-lucide-route" @click="go('C6', selected.id)">Pfad lesen</UButton>
    </ScreenDock>
  </template>
</template>
