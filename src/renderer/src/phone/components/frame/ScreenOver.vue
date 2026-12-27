<script setup lang="ts">
/**
 * Was kurz über dem Inhalt einer Ansicht steht: dass gerade ein Chat beginnt und warum etwas nicht ging
 * (remote-control/219). Es nimmt keinen Platz weg, damit der Verlauf stehen bleibt, und liegt oben: Unten stehen die
 * letzte Zeile und die Knöpfe.
 */
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenNote from './ScreenNote.vue'
import ScreenNotice from './ScreenNotice.vue'

defineProps<{ starting: boolean; problem: string | undefined }>()
const slots = defineSlots<{
  /** Was sich zum Hinweis tun lässt. */
  default?(): unknown
}>()
const t = useRemoteText()
/** Was im Verlauf haftet, beginnt unter dem Hinweis: So hoch verdeckt er den Inhalt. */
const over = useTemplateRef('over')
const sizes = new ResizeObserver(() => {
  const { parentElement, offsetHeight } = over.value ?? {}
  parentElement?.style.setProperty('--covered-top', `${offsetHeight ?? 0}px`)
})
onMounted(() => over.value && sizes.observe(over.value))
onBeforeUnmount(() => sizes.disconnect())
</script>

<template>
  <div ref="over" class="over">
    <ScreenNote v-if="starting" role="status">{{ t.starting }}</ScreenNote>
    <ScreenNotice alert :text="problem">
      <template v-if="slots.default" #default><slot /></template>
    </ScreenNotice>
  </div>
</template>

<style scoped>
.over {
  position: absolute;
  inset: 0 0 auto;
  z-index: 2;
  display: flex;
  flex-direction: column;
  max-height: 100%;
  overflow-y: auto;
  background: var(--base);
}

.over > .note {
  padding-top: 4px;
}
</style>
