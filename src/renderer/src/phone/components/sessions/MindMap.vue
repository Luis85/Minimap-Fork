<script setup lang="ts">
/**
 * Der Gesprächsbaum als Mindmap (remote-control/71): Jeder Knoten ist ein Chat mit Titel, Kernaussage und Stand. Sie
 * wächst nach rechts und rollt in beide Richtungen. Ein Tipp wählt den Chat, dem das Eingabefeld gilt, ein zweiter öffnet
 * ihn (308). Ausgewählte Zweige werden zu einem Konzept und mit ihm zum Pull Request.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import { Merge } from '@lucide/vue'
import type { RemoteRow } from '../../../../../shared/remote'
import { MAX_ORIGINS } from '../../../../../shared/sessions/native-branch'
import type { StartProblem } from '../../api/starts'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import type { useTreeStart } from '../../composables/use-tree-start'
import ComposerDock from '../composer/ComposerDock.vue'
import { mindmap, NODE } from '../../sessions/mindmap'
import { nodesOf, pathTo, treeOf } from '../../sessions/tree'
import MapDock from './MapDock.vue'
import MapNode from './MapNode.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenOver from '../frame/ScreenOver.vue'
import StartProgress from '../start/StartProgress.vue'
import ScreenView from '../frame/ScreenView.vue'

/** Rand der Karte. */
const EDGE = 16

const props = defineProps<{
  /** Der Chat, der gerade aktiv ist; anfangs der, aus dem man kam. */
  session: RemoteRow
  /** Der erste Chat des Gesprächs. */
  root: string
  rows: readonly RemoteRow[] | undefined
  begin: ReturnType<typeof useTreeStart>
  starting: boolean
  problem: StartProblem | undefined
}>()
const emit = defineEmits<{
  back: []
  open: [row: RemoteRow]
  /** Das Eingabefeld gilt ab jetzt diesem Chat. */
  activate: [row: RemoteRow]
  /** Den gescheiterten Start wiederholen. */
  retry: []
}>()
/** Was aus den gewählten Zweigen entstehen soll. */
const text = defineModel<string>({ required: true })
const t = useRemoteText()
const { online, device } = useConnection()
const tree = computed(() => treeOf(props.rows ?? [], props.session.id) ?? treeOf(props.rows ?? [], props.root))
const members = computed(() => tree.value?.members ?? [props.session])
const map = computed(() => mindmap(nodesOf(members.value)))
const titleOf = (id: string): string => members.value.find((row) => row.id === id)?.title ?? ''
const nodes = computed(() =>
  map.value.places.flatMap((place) => {
    const row = members.value.find(({ id }) => id === place.id)
    const from = map.value.lines.filter(({ to }) => to === place.id).map((line) => titleOf(line.from))
    return row ? [{ ...place, row, from }] : []
  })
)
/** Der Weg vom Anfang bis hierher ist hervorgehoben. */
const path = computed(() => pathTo(members.value, props.session.id))
const came = props.session.id
/** Was ein Chat seit einer Nachricht von hier sagt; es gilt, bis seine Zeile etwas Neues nennt. */
const told = ref<Record<string, { line: string; gist: string | undefined }>>({})
function tell(line: string): void {
  const { id, gist } = props.session
  told.value = { ...told.value, [id]: { line, gist } }
}
const toldBy = ({ id, gist }: RemoteRow): string | undefined =>
  told.value[id]?.gist === gist ? told.value[id]?.line : undefined
const picking = ref(false)
const picked = ref<ReadonlySet<string>>(new Set())
const chosen = computed(() => members.value.filter(({ id }) => picked.value.has(id)))
const alone = computed(() => members.value.length === 1)
const locked = computed(() => props.starting || !online.value)

const area = useTemplateRef('area')
onMounted(() => {
  const here = nodes.value.find(({ id }) => id === props.session.id)
  if (!here || !area.value) return
  area.value.scrollLeft = here.x + NODE.width / 2 + EDGE - area.value.clientWidth / 2
  area.value.scrollTop = here.y + NODE.height / 2 + EDGE - area.value.clientHeight / 2
})

/** Ein Chat ohne Zweige ist schon die Auswahl. */
function pick(on: boolean): void {
  picking.value = on
  picked.value = new Set(on && alone.value ? [props.session.id] : [])
}
function tap(row: RemoteRow): void {
  if (!picking.value) return row.id === props.session.id ? emit('open', row) : emit('activate', row)
  const next = new Set(picked.value)
  if (!next.delete(row.id) && next.size < MAX_ORIGINS) next.add(row.id)
  picked.value = next
}
/** Mit der Tastatur steht der erreichte Chat ganz im Bild. */
function show({ target }: FocusEvent): void {
  if (target instanceof HTMLElement && target.matches('.node:focus-visible')) {
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}
/** Weg von einem Chat, den es nicht mehr gibt: zum ersten des Gesprächs, sonst aus der Karte. */
function leave(): void {
  if (tree.value) emit('activate', tree.value.root)
  else emit('back')
}
function submit(): void {
  const branches = chosen.value.map(({ id }) => ({ session: id }))
  const prompt = text.value.trim() || t.value.tree.conceptOf((tree.value?.root ?? props.session).title)
  void props.begin(props.session, { branches, prompt, concept: true })
}
const words = computed(() => {
  const { tree: all } = t.value
  const count = chosen.value.length
  const name = count === MAX_ORIGINS ? all.most(count) : count ? all.task : all.pick
  return { name, empty: name, button: all.concept(count) }
})
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="(tree?.root ?? session).title" @back="$emit('back')">
        <span>{{ t.tree.chats(members.length) }}</span>
        <template v-if="picking" #end>
          <UButton color="neutral" variant="ghost" @click="pick(false)">{{ t.cancel }}</UButton>
        </template>
      </ScreenTop>
    </template>
    <div ref="area" class="area" data-canvas tabindex="0" role="region" :aria-label="t.tree.map" @focusin="show">
      <div class="map" :style="{ width: `${map.width}px`, height: `${map.height}px` }">
        <svg :width="map.width" :height="map.height" fill="none" aria-hidden="true">
          <path
            v-for="line in map.lines"
            :key="`${line.from} ${line.to}`"
            :d="line.path"
            :class="{ here: path.has(line.from) && path.has(line.to) }"
          />
        </svg>
        <MapNode
          v-for="{ row, from, x, y } in nodes"
          :key="row.id"
          :row="row"
          :from="from"
          :here="row.id === session.id"
          :told="toldBy(row)"
          :picked="picking ? picked.has(row.id) : undefined"
          :style="{ left: `${x}px`, top: `${y}px`, width: `${NODE.width}px`, height: `${NODE.height}px` }"
          @tap="tap(row)"
        />
      </div>
    </div>
    <!-- Schwebt über der Karte, in Reichweite des Daumens. -->
    <UButton
      v-if="device.start && !picking"
      class="absolute right-3 bottom-2 bg-default"
      :icon="Merge"
      color="neutral"
      variant="outline"
      @click="pick(true)"
      >{{ alone ? t.tree.concept(0) : t.tree.merge }}</UButton
    >
    <ScreenOver>
      <template #start
        ><StartProgress docked :starting="starting" :problem="problem" @retry="$emit('retry')"
      /></template>
    </ScreenOver>
    <template #footer>
      <ComposerDock
        v-if="picking"
        v-model="text"
        :agent-project="session.projectId"
        at="concept"
        :words="words"
        :ready="chosen.length > 0"
        :locked="locked"
        @send="submit"
      />
      <MapDock
        v-else
        :key="session.id"
        :session="session"
        :came="session.id === came"
        :begin="begin"
        :starting="starting"
        @open="$emit('open', session)"
        @leave="leave"
        @told="tell"
      />
    </template>
  </ScreenView>
</template>

<style scoped>
.area {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.map {
  position: relative;
  flex: none;
  box-sizing: content-box;
  margin: auto;
  padding: 16px 16px 64px;
}

.map > svg {
  position: absolute;
  top: 16px;
  left: 16px;
  overflow: visible;
}

path {
  stroke: var(--line-strong);
  stroke-width: 1.5;
}

path.here {
  stroke: var(--accent);
  stroke-width: 2;
}
</style>
