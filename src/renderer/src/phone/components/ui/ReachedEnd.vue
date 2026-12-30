<script setup lang="ts">
/** Das Ende einer Liste, die in Seiten lädt: Es meldet sich, kurz bevor es ins Bild rollt, einmal. */
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'

const emit = defineEmits<{ reached: [] }>()
const end = useTemplateRef('end')
let sight: IntersectionObserver | undefined
onMounted(() => {
  sight = new IntersectionObserver(
    (seen) => {
      if (!seen.some(({ isIntersecting }) => isIntersecting)) return
      sight?.disconnect()
      emit('reached')
    },
    { rootMargin: '400px' }
  )
  if (end.value) sight.observe(end.value)
})
onBeforeUnmount(() => sight?.disconnect())
</script>

<template><div ref="end" data-slot="list-end" class="h-px" aria-hidden="true" /></template>
