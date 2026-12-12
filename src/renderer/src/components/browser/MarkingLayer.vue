<script setup lang="ts">
/**
 * Die Markierfläche über dem eingefrorenen Bild (design-studio/13, Clickdummy C02):
 * Zeiger und Klicks landen hier, nie auf der Seite. Hover zeigt einen gestrichelten
 * Rahmen, gewählte Ziele einen Rahmen mit Nummer. Punkte rechnet `pagePoint` in
 * CSS-Pixel der Seite um, mit der Layoutgröße, die zum Bild gehört.
 */
import { computed, onScopeDispose, shallowRef, useTemplateRef, watch } from 'vue'
import type { PageRect } from '../../../../shared/browser-marking'
import { pagePoint, surfaceRect } from '../../browser/marking'
import { useMessages } from '../../composables/use-i18n'
import { useBrowserMarkingStore } from '../../stores/browser-marking'
import { useBrowserTabsStore } from '../../stores/browser-tabs'

const marking = useBrowserMarkingStore()
const tabs = useBrowserTabsStore()
const t = useMessages()
const layer = useTemplateRef<HTMLElement>('layer')
/** Die Größe der Fläche in Pixeln der App; ändert sich mit dem Rahmen. */
const size = shallowRef({ width: 0, height: 0 })
const observer = new ResizeObserver(() => {
  const box = layer.value?.getBoundingClientRect()
  size.value = { width: box?.width ?? 0, height: box?.height ?? 0 }
})
watch(layer, (element, before) => {
  if (before) observer.unobserve(before)
  if (element) observer.observe(element)
})
onScopeDispose(() => observer.disconnect())

function pointOf(event: MouseEvent): { x: number; y: number } | undefined {
  const box = layer.value?.getBoundingClientRect()
  const page = marking.page
  if (!box || !page) return undefined
  size.value = { width: box.width, height: box.height }
  return pagePoint({ x: event.clientX, y: event.clientY }, box, page.viewport)
}

/** Ein Zeigerschritt je Bild: Der Hover fragt nicht öfter, als er zeichnen kann. */
let frame = 0
let latest: { x: number; y: number } | undefined
function move(event: PointerEvent): void {
  latest = pointOf(event)
  if (frame || !latest) return
  frame = requestAnimationFrame(() => {
    frame = 0
    if (latest) void marking.hover(latest)
  })
}
onScopeDispose(() => cancelAnimationFrame(frame))

function click(event: MouseEvent): void {
  const point = pointOf(event)
  if (point) void marking.pick(point)
}

const place = (box: PageRect) => {
  const page = marking.page
  const rect = page ? surfaceRect(box, size.value, page.viewport) : box
  return { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.width}px`, height: `${rect.height}px` }
}

const hover = computed(() => (marking.hoverBox ? place(marking.hoverBox) : undefined))
const boxes = computed(() =>
  marking.targets.map((target, index) => ({ key: target.backendNodeId, no: index + 1, style: place(target.box) }))
)
</script>

<template>
  <div
    v-if="marking.page && tabs.mode === 'elements'"
    ref="layer"
    class="marking-layer"
    data-marking-layer
    :aria-label="t.browser.marking.layer"
    @pointermove="move"
    @pointerleave="marking.leave()"
    @click="click"
  >
    <div v-if="hover" class="pick-hover" :style="hover" />
    <div v-for="box in boxes" :key="box.key" class="pick-box" :style="box.style">
      <span class="pick-no">{{ box.no }}</span>
    </div>
  </div>
</template>

<style scoped>
.marking-layer {
  position: absolute;
  inset: 0;
  overflow: hidden;
  cursor: crosshair;
}

.pick-hover,
.pick-box {
  position: absolute;
  box-sizing: border-box;
  pointer-events: none;
}

.pick-hover {
  border: 1px dashed var(--accent);
}

.pick-box {
  border: 2px solid var(--accent);
}

.pick-no {
  position: absolute;
  top: -10px;
  left: -10px;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  box-sizing: border-box;
  color: var(--on-primary);
  background: var(--primary-fill);
  border-radius: 9px;
  font-size: var(--text-s);
  font-weight: 600;
  line-height: 18px;
  text-align: center;
}
</style>
