<script setup lang="ts">
/** Die Bilder und Dateien an deiner Nachricht: als Vorschau, wo sie sich zeigen lassen, sonst mit Anzahl und Namen. */
import { FileText, Image } from '@lucide/vue'
import { useRemoteText } from '../../composables/use-remote-text'
import SentImage from './SentImage.vue'

defineProps<{
  /** So viele Bilder. */
  images: number | undefined
  /** Der Chat und der Auftrag, unter denen der Rechner sie zeigen kann. */
  sent: { session: string; turn: string } | undefined
  /** Die Bilder selbst, solange die Nachricht unterwegs ist. */
  previews: readonly string[] | undefined
  /** Die Namen der Dateien. */
  files: readonly string[] | undefined
}>()
const t = useRemoteText()
</script>

<template>
  <div v-if="sent && images" class="pictures">
    <SentImage
      v-for="nth in images"
      :key="nth"
      :session="sent.session"
      :picture="{ turn: sent.turn, index: nth - 1, count: images }"
    />
  </div>
  <div v-else-if="previews?.length" class="pictures" role="img" :aria-label="t.images.attached(previews.length)">
    <img v-for="(preview, nth) in previews" :key="nth" :src="preview" alt="" />
  </div>
  <span v-else-if="images" class="images text-muted"
    ><Image :size="14" aria-hidden="true" />{{ t.images.attached(images) }}</span
  >
  <span v-for="name in files" :key="name" class="images text-muted"
    ><FileText :size="14" aria-hidden="true" />{{ name }}</span
  >
</template>

<style scoped>
/* Eine Vorschau unterwegs ist so groß wie die spätere (`SentImage.vue`). */
.pictures {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
}

.pictures > img {
  box-sizing: border-box;
  width: 88px;
  height: 88px;
  object-fit: cover;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
}

.images {
  overflow-wrap: anywhere;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  justify-self: end;
  font-size: var(--text-s);
}
</style>
