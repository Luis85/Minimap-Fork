<script setup lang="ts">
import { computed, onMounted, onScopeDispose, useTemplateRef, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useDomEvent } from '../../composables/use-dom-event'
import type { Tab } from '../../sessions/native-references'
const props = defineProps<{
  tab: Tab
  matches: string[]
  active: number
  loading: boolean
  listId: string
  external: boolean
  images: boolean
  skills: boolean
}>()
defineEmits<{ open: [tab: Tab]; choose: [index: number]; dismiss: []; browse: [] }>()
const messages = useMessages()
const t = computed(() => messages.value.nativeReferences)
const list = useTemplateRef('list')
const panel = useTemplateRef('panel')
let observer: ResizeObserver | undefined
function availableTop(form: HTMLFormElement) {
  const header = form.closest('.native-chat')?.querySelector(':scope > header')
  return Math.max(0, header?.getBoundingClientRect().bottom ?? 0)
}
// Die oberste Ebene hält die Auswahl aus dem scrollbaren Fußbereich heraus.
// Bei geteilten Feldern zählt der Platz über genau dieser Eingabe.
function place() {
  const box = panel.value
  const form = box?.closest('form')
  if (!box || !form) return
  const rect = form.getBoundingClientRect()
  const top = availableTop(form)
  const skills = props.tab === 'skills'
  const width = Math.min(rect.width, skills ? 300 : 460)
  box.style.width = `${width}px`
  box.style.left = `${skills ? rect.right - width : rect.left}px`
  box.style.bottom = `${window.innerHeight - rect.top + 6}px`
  box.style.maxHeight = `${Math.max(0, rect.top - top - 12)}px`
}
function observeSize(form: HTMLFormElement) {
  if (typeof ResizeObserver === 'undefined') return
  observer = new ResizeObserver(place)
  observer.observe(form)
  const pane = form.closest('.native-chat')
  if (pane) observer.observe(pane)
}
onMounted(() => {
  const box = panel.value
  if (!box) return
  const form = box.closest('form')
  if (!form) return
  place()
  if (box.isConnected) box.showPopover?.()
  observeSize(form)
})
onScopeDispose(() => observer?.disconnect())
useDomEvent('window', 'resize', place)
useDomEvent('document', 'scroll', place, { capture: true })
watch(() => props.tab, place, { flush: 'post' })
watch(
  [() => props.active, () => props.matches],
  ([index]) => list.value?.children[index]?.scrollIntoView?.({ block: 'nearest' }),
  { flush: 'post' }
)
</script>
<template>
  <section ref="panel" popover="manual" class="picker" @keydown.esc.stop.prevent="$emit('dismiss')">
    <!-- Beim Wechsel der Liste bleibt die Schreibmarke auch in WebKit im Eingabefeld. -->
    <div class="tabs" @mousedown.prevent>
      <button type="button" class="button quiet" :aria-pressed="tab === 'files'" @click="$emit('open', 'files')">
        {{ t.files }}
      </button>
      <button
        v-if="skills"
        type="button"
        class="button quiet"
        :aria-pressed="tab === 'skills'"
        @click="$emit('open', 'skills')"
      >
        {{ t.skills }}
      </button>
      <button class="button quiet close" type="button" :aria-label="t.close" :title="t.close" @click="$emit('dismiss')">
        ×
      </button>
    </div>
    <div v-if="tab === 'files' && external" class="external">
      <button type="button" class="button quiet" @mousedown.prevent @click="$emit('browse')">
        {{ t.external }}
      </button>
      <p>{{ t.limits }}<br v-if="images" />{{ images ? t.images : '' }}</p>
    </div>
    <p v-if="!matches.length" role="status">{{ loading ? t.loading : t.empty }}</p>
    <div :id="listId" ref="list" role="listbox" :aria-label="t[tab]">
      <button
        v-for="(item, index) in matches"
        :id="listId + '-' + index"
        :key="item"
        type="button"
        role="option"
        :title="item"
        :aria-selected="active === index"
        class="button quiet"
        tabindex="-1"
        @pointerdown.prevent
        @click="$emit('choose', index)"
      >
        <span class="prefix" aria-hidden="true">{{ tab === 'files' ? '@' : '/' }}</span>
        <span class="truncate">{{ item }}</span>
        <span v-if="active === index" class="enter" aria-hidden="true">↵</span>
      </button>
    </div>
  </section>
</template>
<style scoped>
.picker {
  position: fixed;
  inset: auto;
  box-sizing: border-box;
  margin: 0;
  color: var(--text);
  border: 1px solid var(--composer-edge);
  border-radius: var(--radius-l);
  background: var(--composer-background);
  padding: 6px;
  overflow: auto;
  overscroll-behavior: contain;
}
.tabs {
  display: flex;
  gap: 6px;
  border-bottom: 1px solid var(--composer-edge);
  padding-bottom: 4px;
  margin-bottom: 4px;
}
.external {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 8px;
}
.external p {
  font-size: var(--text-s);
  padding: 3px 6px;
}
.close,
.enter {
  margin-left: auto;
  color: var(--muted);
}
.prefix {
  flex: none;
  color: var(--muted);
}
[role='listbox'] {
  max-height: min(20vh, 170px);
  overflow: auto;
}
.button {
  min-height: 28px;
  padding: 3px 7px;
  font-size: var(--text-m);
}
[role='option'] {
  display: flex;
  justify-content: flex-start;
  width: 100%;
  gap: 8px;
}
.picker .button[aria-pressed='true'],
.picker .button[aria-selected='true'] {
  background: var(--composer-control);
  color: var(--text);
}
p {
  padding: 6px;
  color: var(--muted);
  margin: 0;
}
</style>
