<script setup lang="ts">
/** Ein langer Text, zuerst nur sein Anfang; ein Knopf zeigt den Rest. Passt er ganz hin, fehlt der Knopf. */
import UButton from '@nuxt/ui/components/Button.vue'
import { onBeforeUnmount, onMounted, ref, useId, useTemplateRef } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'

defineSlots<{ default(): unknown }>()
const t = useRemoteText()
const id = useId()
const box = useTemplateRef('box')
const open = ref(false)
const long = ref(false)
const observer = new ResizeObserver(() => {
  const { value: element } = box
  if (element && !open.value) long.value = element.scrollHeight > element.clientHeight + 1
})
onMounted(() => {
  if (box.value) observer.observe(box.value)
})
onBeforeUnmount(() => observer.disconnect())
</script>

<template>
  <div
    :id="id"
    ref="box"
    :class="[
      !open && 'max-h-[12.5em] overflow-hidden',
      !open && long && 'mask-[linear-gradient(to_bottom,black_calc(100%-3em),transparent)]'
    ]"
  >
    <slot />
  </div>
  <UButton
    v-if="long"
    class="-ml-3"
    color="neutral"
    variant="ghost"
    :aria-expanded="open"
    :aria-controls="id"
    @click="open = !open"
    >{{ open ? t.less : t.more }}</UButton
  >
</template>
