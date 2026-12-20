<script setup lang="ts">
// Die Übersicht unten rechts (projektkarte/03), die Minimap der Karte: je Bahn ein Balken nach ihrer Höhe, mit
// „n braucht dich“ als Wort, und das Sichtfenster des Bildlaufs als Rahmen. Ein Klick auf eine Bahn springt dorthin,
// ohne Schwenk. Fest an ihrem Platz, immer nach Norden; keine Bewegung außer dem Rahmen.
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { m } from '@src/renderer/src/composables/use-i18n'
import type { Index, Layout } from './karte'
import type { MapTexts } from './texte'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'

const props = defineProps<{ index: Index; layout: Layout; scroller: HTMLElement | undefined; texts: MapTexts }>()
const view = ref({ top: 0, height: 1 })
/** Ausgeblendet oder nicht; in der App gemerkt je Ordner (Entscheidung 21), hier nur für die Sitzung. */
const hidden = ref(false)

const titleOf = (id: string): string => props.index.byId.get(id)?.title ?? props.texts.withoutIdea
const total = computed(() => Math.max(props.layout.rows, 1))

function measure(): void {
  const el = props.scroller
  if (!el || !el.scrollHeight) return
  view.value = { top: el.scrollTop / el.scrollHeight, height: Math.min(el.clientHeight / el.scrollHeight, 1) }
}

function jump(row: number): void {
  const el = props.scroller
  if (!el) return
  el.scrollTop = Math.max(0, (row / total.value) * el.scrollHeight - 8)
}

watch(
  () => props.scroller,
  (el, old) => {
    old?.removeEventListener('scroll', measure)
    el?.addEventListener('scroll', measure, { passive: true })
    measure()
  },
  { immediate: true }
)
watch(() => props.layout, () => requestAnimationFrame(measure))
onBeforeUnmount(() => props.scroller?.removeEventListener('scroll', measure))
</script>

<template>
  <button
    v-if="hidden"
    type="button"
    class="icon-button overview-toggle"
    :aria-label="texts.showOverview"
    :title="texts.showOverview"
    @click="hidden = false"
  >
    <AppIcon name="layers" class="small" />
  </button>
  <nav v-else class="map-overview" :aria-label="texts.overview" :style="{ '--lanes': layout.lanes.length }">
    <button
      type="button"
      class="icon-button hide"
      :aria-label="texts.hideOverview"
      :title="texts.hideOverview"
      @click="hidden = true"
    >
      <AppIcon name="close" class="small" />
    </button>
    <div class="lanes">
      <button
        v-for="lane in layout.lanes"
        :key="lane.id"
        type="button"
        class="lane"
        :style="{ flexGrow: lane.span }"
        @click="jump(lane.row)"
      >
        <span class="truncate">{{ titleOf(lane.id) }}</span>
        <span v-if="lane.needsYou" class="status-label status-needs-you"
          ><span class="status-dot" />{{ lane.needsYou }} {{ m().status.sessionCount['needs-you'](lane.needsYou) }}</span
        >
        <span v-else-if="lane.running" class="status-label status-running"
          ><span class="status-dot" />{{ lane.running }} {{ m().status.sessionCount.running(lane.running) }}</span
        >
      </button>
      <div class="window" aria-hidden="true" :style="{ top: `${view.top * 100}%`, height: `${view.height * 100}%` }" />
    </div>
  </nav>
</template>

<style scoped>
.map-overview {
  position: absolute;
  inset-block-end: 14px;
  inset-inline-start: 14px;
  z-index: 3;
  width: 220px;
  height: clamp(110px, calc(var(--lanes) * 20px), 220px);
  padding: 6px;
  background: var(--sidebar);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-m);
}

.overview-toggle {
  position: absolute;
  inset-block-end: 14px;
  inset-inline-start: 14px;
  z-index: 3;
  background: var(--sidebar);
  border: 1px solid var(--line-strong);
}

.hide {
  position: absolute;
  inset-block-start: -11px;
  inset-inline-end: -11px;
  z-index: 1;
  width: 22px;
  height: 22px;
  background: var(--sidebar);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-round);
}

.lanes {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  height: 100%;
  overflow: hidden;
}

.lane {
  display: flex;
  flex-basis: 0;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px;
  flex-shrink: 0;
  min-height: 16px;
  padding: 0 5px;
  overflow: hidden;
  color: var(--muted);
  font: inherit;
  font-size: var(--text-small);
  line-height: 1.2;
  text-align: start;
  background: var(--surface);
  border: 0;
  border-radius: var(--radius-s);
  cursor: pointer;
}

.lane:hover {
  background: var(--hover);
}

.lane .status-label {
  flex: none;
  white-space: nowrap;
}

.window {
  position: absolute;
  inset-inline: -3px;
  border: 1px solid var(--line-accent);
  border-radius: var(--radius-s);
  pointer-events: none;
}
</style>
