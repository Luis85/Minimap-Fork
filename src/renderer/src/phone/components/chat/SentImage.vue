<script setup lang="ts">
/** Ein Bild an der eigenen Nachricht: erst sein Platz, dann die Vorschau, sobald es ins Bild rollt; ein Tipp öffnet es groß. */
import { ImageOff } from '@lucide/vue'
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { useSentImage } from '../../composables/use-sent-image'
import type { Picture } from '../../route'

const props = defineProps<{ session: string; picture: Picture }>()
const t = useRemoteText()
const { navigation } = usePhone()
const tile = useTemplateRef('tile')
const near = ref(false)
const { url, problem } = useSentImage(props.session, props.picture, () => near.value)
let sight: IntersectionObserver | undefined
onMounted(() => {
  sight = new IntersectionObserver((seen) => {
    if (!seen.some(({ isIntersecting }) => isIntersecting)) return
    near.value = true
    sight?.disconnect()
  })
  if (tile.value) sight.observe(tile.value)
})
onBeforeUnmount(() => sight?.disconnect())
const shown = () => {
  const { picture } = navigation.route.value
  return picture?.turn === props.picture.turn && picture.index === props.picture.index
}
// Das große Bild ist zu; ohne das begänne die Tastatur wieder oben auf der Seite.
watch(shown, async (open) => {
  await nextTick()
  if (!open) tile.value?.focus({ preventScroll: true })
})
</script>

<template>
  <span v-if="problem === 'gone'" ref="tile" class="tile gone"
    ><ImageOff :size="18" aria-hidden="true" />{{ t.images.gone }}</span
  >
  <button
    v-else
    ref="tile"
    type="button"
    class="tile"
    :aria-label="t.images.open(picture.index + 1, picture.count)"
    @click="navigation.openPicture(picture)"
  >
    <img v-if="url" :src="url" alt="" draggable="false" />
  </button>
</template>

<style scoped>
/* Der Platz steht fest, bevor das Bild da ist: Es rückt nichts. */
.tile {
  box-sizing: border-box;
  width: 88px;
  height: 88px;
  padding: 0;
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
  cursor: pointer;
}

.gone {
  display: grid;
  gap: 4px;
  place-content: center;
  justify-items: center;
  padding: 4px;
  color: var(--muted);
  font-size: var(--text-s);
  line-height: 1.25;
  text-align: center;
  cursor: default;
}

img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
