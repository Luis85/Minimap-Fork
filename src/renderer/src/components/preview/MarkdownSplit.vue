<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, onDeactivated, ref, useTemplateRef, watch } from 'vue'
import { observeDocumentSize } from '../../preview/document-size'
import { useMessages } from '../../composables/use-i18n'
import { useDocumentDivider } from '../../composables/use-document-divider'

const coupled = defineModel<boolean>('coupled', { default: true })
const props = defineProps<{ split: boolean }>()
const labels = computed(() => messages.value.files.documentSplit)
const messages = useMessages()
const root = useTemplateRef<HTMLElement>('root')
const group = useTemplateRef<HTMLElement>('group')
const reader = useTemplateRef<HTMLElement>('reader')
const narrow = ref(false)
const stacked = ref(false)
const swapped = ref(false)
const maximized = ref<'reader' | 'source'>()
const vertical = computed(() => !(stacked.value || narrow.value))
const divider = useDocumentDivider(group, vertical, swapped)
const { share } = divider
let stop: (() => void) | undefined
onMounted(() => {
  const rootElement = root.value!
  function measure() {
    if (rootElement.clientWidth > 0) narrow.value = rootElement.clientWidth < 600
  }
  measure()
  stop = observeDocumentSize(measure, rootElement)
})
onBeforeUnmount(() => stop?.())
onDeactivated(() => {
  maximized.value = undefined
  divider.cancel()
})
watch(
  () => props.split,
  () => {
    maximized.value = undefined
  }
)
function maximize(side: 'reader' | 'source') {
  maximized.value = maximized.value === side ? undefined : side
}
defineExpose({ reader })
</script>
<template>
  <div ref="root" class="source-layout" :class="{ divided: split }">
    <div v-if="split" class="split-tools" role="group" :aria-label="labels.layout">
      <label class="coupling"><input v-model="coupled" type="checkbox" name="scroll-sync" />{{ labels.sync }}</label>
      <button class="button swap" type="button" @click="swapped = !swapped">{{ labels.swap }}</button>
      <button
        class="button stack"
        type="button"
        :disabled="narrow"
        :aria-pressed="!vertical"
        @click="stacked = !stacked"
      >
        {{ vertical ? labels.stack : labels.beside }}
      </button>
      <button
        v-for="side in ['source', 'reader'] as const"
        :key="side"
        type="button"
        class="button"
        :class="'maximize-' + side"
        :aria-pressed="maximized === side"
        @click="maximize(side)"
      >
        {{ maximized === side ? labels.restore : labels[side] }}
      </button>
    </div>
    <div
      ref="group"
      class="split-panes"
      :class="{ stacked: !vertical, swapped, solo: !split || maximized }"
      :style="{ '--first': share + 'fr', '--second': 100 - share + 'fr' }"
    >
      <div v-show="maximized !== 'reader'" class="split-source"><slot /></div>
      <div
        v-if="split"
        v-show="!maximized"
        role="separator"
        tabindex="0"
        class="document-divider"
        :aria-label="labels.divider"
        :title="labels.divider"
        :aria-orientation="vertical ? 'vertical' : 'horizontal'"
        :aria-valuemin="20"
        :aria-valuemax="80"
        :aria-valuenow="share"
        @keydown="divider.key"
        @dblclick.prevent="divider.set(50)"
        @pointerdown="divider.begin"
        @pointermove="divider.move"
        @pointerup="divider.finish"
        @lostpointercapture="divider.cancel"
      />
      <div v-if="split" v-show="maximized !== 'source'" ref="reader" class="split-reader" tabindex="0">
        <slot name="reader" />
      </div>
    </div>
  </div>
</template>
<style scoped>
.coupling {
  display: flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  font-size: var(--text-s);
}
.split-reader {
  overflow-anchor: none;
}
.split-reader :deep([data-current-block]) {
  outline: 1px solid var(--line-accent);
  outline-offset: -1px;
  background-color: color-mix(in srgb, var(--accent) 8%, transparent);
}
.source-layout {
  height: 100%;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.source-layout.divided {
  min-height: 320px;
}
.split-tools {
  display: flex;
  flex-wrap: wrap;
  max-height: 40%;
  flex: none;
  gap: 4px;
  padding: 4px 8px;
  overflow: auto;
  border-bottom: 1px solid var(--line);
}
.split-tools button {
  white-space: nowrap;
  flex: none;
  font-size: var(--text-s);
  padding: 3px 6px;
}
.split-panes {
  display: grid;
  min-height: 0;
  flex: 1;
  grid-template-columns: minmax(0, var(--first)) 9px minmax(0, var(--second));
  grid-template-rows: minmax(0, 1fr);
}
.split-panes.stacked {
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, var(--first)) 9px minmax(0, var(--second));
}
.split-panes.solo {
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
}
.split-reader,
.split-source {
  min-width: 0;
  min-height: 0;
  overflow: auto;
}
.swapped .split-reader {
  order: -1;
}
.swapped .split-source {
  order: 1;
}
.document-divider {
  touch-action: none;
  cursor: col-resize;
  user-select: none;
  background: linear-gradient(to right, transparent 4px, var(--line-strong) 4px 5px, transparent 5px);
}
.stacked .document-divider {
  cursor: row-resize;
  background: linear-gradient(to bottom, transparent 4px, var(--line-strong) 4px 5px, transparent 5px);
}
.document-divider:hover,
.document-divider:focus-visible {
  background: var(--selected);
  outline: 1px solid var(--accent);
  outline-offset: -2px;
}
</style>
