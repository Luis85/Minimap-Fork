<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, shallowRef, useId, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useNativeMedia } from '../../composables/use-native-media'
import type { DocumentImage } from '../../preview/document-image'
import { mediaMeta, mediaStill, type MediaBlock } from '../../sessions/native-media-view'
import NativeMediaCues from './NativeMediaCues.vue'

const ImageViewer = defineAsyncComponent(() => import('../preview/ImageViewer.vue'))

/**
 * Ein Medium im Verlauf (native-agent-sessions/51): Quelle, Version, Auszug oder Original, Textalternative,
 * ein lokales Bild erst auf Wunsch und die Zeitmarken. Eine Webadresse bleibt Text und wird nie geladen.
 */
const props = defineProps<{ block: MediaBlock }>()
const emit = defineEmits<{ quote: [text: string] }>()

const messages = useMessages()
const t = computed(() => messages.value.nativeChat.blocks.media)
const altId = useId()
const target = computed(() => mediaStill(props.block))
const { still, load } = useNativeMedia(() => {
  const value = target.value
  return value && 'path' in value ? value.path : undefined
})
const reason = computed(() => {
  if (still.value.phase === 'failed') return still.value.reason
  return target.value && 'reason' in target.value ? target.value.reason : undefined
})
const meta = computed(() => mediaMeta(props.block, still.value.phase === 'ready', t.value))
const image = useTemplateRef<HTMLImageElement>('image')
const stillButton = useTemplateRef<HTMLButtonElement>('stillButton')
const opened = shallowRef<DocumentImage>()

async function request() {
  await load()
  await nextTick()
  stillButton.value?.focus()
}
function open() {
  if (still.value.phase !== 'ready' || !image.value) return
  const { url, blob } = still.value
  opened.value = { element: image.value, url, blob, alt: props.block.alt, title: props.block.title }
}
</script>
<template>
  <header class="control-row">
    <strong data-find-text>{{ block.title }}</strong>
    <span class="note">{{ t.kind[block.kind] }}</span>
  </header>
  <p class="note meta">{{ meta }}</p>
  <p v-if="block.source.address" class="note address">
    {{ t.address }}: <span dir="ltr">{{ block.source.address }}</span>
  </p>
  <p :id="altId" class="alt" dir="auto" data-find-text>{{ block.alt }}</p>
  <p v-if="reason" class="note reason">{{ t.reason[reason] }}</p>
  <template v-else-if="target && 'path' in target">
    <button
      v-if="still.phase === 'ready'"
      ref="stillButton"
      class="still"
      type="button"
      :aria-label="t.enlarge"
      :aria-describedby="altId"
      @click="open"
    >
      <img ref="image" :src="still.url" :alt="block.alt" draggable="false" />
    </button>
    <p v-else-if="still.phase === 'loading'" class="note" role="status">{{ t.loading }}</p>
    <div v-else>
      <button class="button quiet small load" type="button" :aria-describedby="altId" @click="request">
        {{ t.load }}
      </button>
    </div>
  </template>
  <NativeMediaCues v-if="block.cues?.length" :block="block" :cues="block.cues" @quote="emit('quote', $event)" />
  <ImageViewer v-if="opened" :images="[opened]" :initial="opened" @close="opened = undefined" />
</template>
<style scoped>
header strong {
  flex: 1;
  min-width: 0;
}
.note {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}
.alt {
  margin: 0;
}
.still {
  justify-self: start;
  max-width: 100%;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
  background: none;
  cursor: zoom-in;
}
.still img {
  display: block;
  max-width: 100%;
  max-height: 360px;
  object-fit: contain;
}
</style>
