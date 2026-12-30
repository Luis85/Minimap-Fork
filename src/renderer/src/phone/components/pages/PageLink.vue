<script setup lang="ts">
/** Ein Verweis im Text; „Zurück“ führt den Fokus wieder auf ihn. Aussehen und Fläche stehen in `phone.css`. */
import { useTemplateRef } from 'vue'
import { useRowFocus } from '../../composables/use-view-focus'

const props = defineProps<{
  text: string
  /** Woran „Zurück“ ihn wiederfindet. */
  id: string
}>()
defineEmits<{ open: [] }>()
useRowFocus(useTemplateRef('link'), () => props.id)
</script>

<template>
  <span
    ref="link"
    role="link"
    tabindex="0"
    data-slot="page-link"
    class="page-link"
    @click="$emit('open')"
    @keydown.enter.prevent="$emit('open')"
    >{{ text }}</span
  >
</template>
