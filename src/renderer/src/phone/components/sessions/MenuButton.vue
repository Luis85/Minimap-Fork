<script setup lang="ts">
/** „⋯“ im Kopf eines Chats (remote-control/260): Es öffnet sein Menü und ist hervorgehoben, solange es offen ist. */
import UButton from '@nuxt/ui/components/Button.vue'
import { Ellipsis } from '@lucide/vue'
import { nextTick, useTemplateRef, watch } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{ open: boolean }>()
defineEmits<{ show: [] }>()
const t = useRemoteText()
const button = useTemplateRef<{ $el: HTMLElement }>('button')
// Das Blatt ist fort; ohne das begänne die Tastatur wieder oben auf der Seite.
watch(
  () => props.open,
  async (open) => {
    await nextTick()
    if (!open) button.value?.$el.focus({ preventScroll: true })
  }
)
</script>

<template>
  <UButton
    ref="button"
    data-slot="menu-button"
    class="aria-expanded:bg-elevated"
    square
    :icon="Ellipsis"
    color="neutral"
    variant="ghost"
    :aria-label="t.menu.title"
    aria-haspopup="dialog"
    :aria-expanded="open"
    @click="$emit('show')"
  />
</template>
