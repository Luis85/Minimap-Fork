<script setup lang="ts">
/**
 * Das Genaue an einer Freigabe (remote-control/235), Zeichen für Zeichen: Befehl, Dateiänderung oder ein Text. Langes rollt
 * hier und nennt, wie viele Zeilen noch folgen; ein Tipp darauf blättert weiter.
 */
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { moves } from '../../frame/glide'

defineProps<{
  /** Der Name des Ausschnitts für Vorleser. */
  label: string
  code?: boolean
}>()
defineSlots<{ default(): unknown }>()
const t = useRemoteText()
const box = useTemplateRef('box')
const rest = ref(0)
/** Was noch folgt, in Zeilen der eigenen Schrift. */
function look(): void {
  const element = box.value
  if (!element) return
  const line = Number.parseFloat(getComputedStyle(element).lineHeight) || 20
  rest.value = Math.max(0, Math.round((element.scrollHeight - element.clientHeight - element.scrollTop) / line))
}
function onward(): void {
  const element = box.value
  element?.scrollBy({ top: element.clientHeight - 40, behavior: moves() ? 'smooth' : 'auto' })
}
const sizes = new ResizeObserver(look)
onMounted(() => {
  look()
  if (box.value) sizes.observe(box.value)
})
onBeforeUnmount(() => sizes.disconnect())
</script>

<template>
  <div class="exact">
    <div ref="box" class="text" :class="{ code }" role="region" :aria-label="label" tabindex="0" @scroll.passive="look">
      <slot />
    </div>
    <button v-if="rest" type="button" class="rest" @click="onward">
      <span>{{ t.approval.rest(rest) }}</span>
    </button>
  </div>
</template>

<style scoped>
.exact {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.text {
  box-sizing: border-box;
  min-height: 0;
  max-height: calc(var(--visible-height, 100dvh) * 0.34);
  padding: 10px 12px;
  overflow: auto;
  font-size: var(--text-m);
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  overscroll-behavior: contain;
  background: var(--inset);
  border-radius: 12px;
}

.code {
  font-family: var(--mono);
}

.text:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.rest {
  position: absolute;
  right: 6px;
  bottom: 0;
  display: grid;
  place-items: end;
  min-width: 44px;
  height: 44px;
  padding: 0;
  color: var(--text);
  font: inherit;
  background: none;
  border: 0;
  cursor: pointer;
}

.rest span {
  margin-bottom: 6px;
  padding: 3px 10px;
  font-size: var(--text-s);
  background: var(--line);
  border-radius: var(--radius-round);
}
</style>
