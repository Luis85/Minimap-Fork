<script setup lang="ts">
/** Die Rückfrage vor etwas, das am Rechner sofort wirkt; sie nimmt den Platz des unteren Randes ein. */
import UButton from '@nuxt/ui/components/Button.vue'
import { onMounted, useTemplateRef } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { useTapGuard } from '../../composables/use-tap-guard'
import ScreenDock from '../frame/ScreenDock.vue'

defineProps<{ question: string; action: string; locked: boolean }>()
defineEmits<{ confirm: []; cancel: [] }>()
defineSlots<{ default?(): unknown }>()
const t = useRemoteText()
const waiting = useTapGuard()
const group = useTemplateRef<{ $el: HTMLElement }>('group')
// Der Knopf, der hierher führte, ist fort; ohne das begänne die Tastatur wieder oben auf der Seite.
onMounted(() => group.value?.$el.focus({ preventScroll: true }))
</script>

<template>
  <ScreenDock ref="group" choice role="group" tabindex="-1" :aria-label="question">
    <p>{{ question }}</p>
    <slot />
    <UButton class="flex-1" color="neutral" variant="outline" @click="$emit('cancel')">{{ t.cancel }}</UButton>
    <UButton class="flex-1" :disabled="locked || waiting" @click="$emit('confirm')">{{ action }}</UButton>
  </ScreenDock>
</template>
