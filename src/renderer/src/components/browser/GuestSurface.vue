<script setup lang="ts">
/**
 * Die Fläche, über der die native View der Seite steht (design-studio/09): meldet
 * ihr Rechteck (`useGuestBounds`) und zeigt die eingefrorene Aufnahme, solange
 * eine Fläche der App darüber liegt (`useGuestFreeze`).
 */
import { useTemplateRef } from 'vue'
import { useGuestBounds } from '../../composables/use-guest-bounds'
import { useGuestFreeze } from '../../composables/use-guest-freeze'
import { useMessages } from '../../composables/use-i18n'
import { useBrowserTabsStore } from '../../stores/browser-tabs'

const props = defineProps<{ tabId: string; hidden: boolean }>()
const store = useBrowserTabsStore()
const t = useMessages()
const surface = useTemplateRef<HTMLElement>('surface')

const { image, concealed } = useGuestFreeze({ tabId: () => props.tabId, showing: () => !props.hidden })
useGuestBounds(
  surface,
  () => props.tabId,
  () => !props.hidden && !concealed.value,
  () => store.nextGeneration()
)
</script>

<template>
  <div ref="surface" class="guest-surface" data-guest-surface>
    <img v-if="image" class="frozen" :src="image" :alt="t.browser.frozen" />
  </div>
</template>

<style scoped>
.guest-surface {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  background: var(--inset);
}

.frozen {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: fill;
}
</style>
