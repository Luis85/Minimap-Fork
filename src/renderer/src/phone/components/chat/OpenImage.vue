<script setup lang="ts">
/** Ein gesendetes Bild groß über dem Chat (remote-control/227). Knopf, Esc und „Zurück“ führen an dieselbe Stelle im Verlauf. */
import UButton from '@nuxt/ui/components/Button.vue'
import { X } from '@lucide/vue'
import { onMounted, useId, useTemplateRef } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { useSentImage } from '../../composables/use-sent-image'
import { offerWayBack } from '../../composables/use-way-back'
import { useZoom } from '../../composables/use-zoom'
import type { Picture } from '../../route'
import LoadingState from '../ui/LoadingState.vue'

const props = defineProps<{ session: string; picture: Picture }>()
const emit = defineEmits<{ close: [] }>()
const t = useRemoteText()
const id = useId()
const dialog = useTemplateRef('dialog')
const heading = useTemplateRef('heading')
const { url, problem, load } = useSentImage(props.session, props.picture, () => true)
const { down, move, up, style } = useZoom(useTemplateRef('area'))
offerWayBack(() => emit('close'))
onMounted(() => {
  dialog.value?.showModal()
  heading.value?.focus({ preventScroll: true })
})
</script>

<template>
  <dialog ref="dialog" :aria-labelledby="id" @cancel.prevent="$emit('close')">
    <header>
      <h2 :id="id" ref="heading" tabindex="-1">{{ t.images.nth(picture.index + 1, picture.count) }}</h2>
      <UButton square :icon="X" color="neutral" variant="ghost" :aria-label="t.close" @click="$emit('close')" />
    </header>
    <div
      v-if="url"
      ref="area"
      class="area"
      data-canvas
      @pointerdown="down"
      @pointermove="move"
      @pointerup="up"
      @pointercancel="up"
    >
      <img :src="url" :alt="t.images.nth(picture.index + 1, picture.count)" :style="style" draggable="false" />
    </div>
    <p v-else-if="problem === 'gone'" class="gone" role="status">{{ t.images.gone }}</p>
    <LoadingState v-else :text="t.waits.picture" class="loading" :failed="problem === 'failed'" @retry="load" />
  </dialog>
</template>

<style scoped>
dialog {
  position: fixed;
  inset: 0;
  box-sizing: border-box;
  width: 100%;
  max-width: none;
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: env(safe-area-inset-top) 0 env(safe-area-inset-bottom);
  overflow: clip;
  color: inherit;
  background: var(--base);
  border: 0;
}

dialog[open] {
  display: flex;
  flex-direction: column;
}

header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  min-height: 56px;
  padding: 0 4px 0 16px;
}

h2 {
  margin: 0;
  font-size: var(--text-l);
  outline: none;
}

.area {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  /* Beide Finger gehören dem Bild; sonst vergrößerte Safari die Seite. */
  touch-action: none;
  user-select: none;
}

img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.gone,
.loading {
  margin: auto 16px;
  color: var(--muted);
  text-align: center;
}
</style>
