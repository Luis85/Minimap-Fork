<script setup lang="ts">
/** Ein Stand als Wort mit Zeichen und Farbe; ohne Farbe bleibt er lesbar. */
import type { StateLook } from '../../state-looks'

defineProps<{ look: StateLook; text: string }>()
/** Was nur Vorleser dazu hören. */
defineSlots<{ default?(): unknown }>()
const tones: Record<StateLook['tone'], string> = {
  warning: 'text-warning',
  info: 'text-info',
  success: 'text-success',
  error: 'text-error',
  neutral: 'text-muted'
}
</script>

<template>
  <span
    data-slot="state"
    class="inline-flex flex-none items-center gap-1 text-sm font-semibold whitespace-nowrap"
    :class="tones[look.tone]"
    ><component :is="look.icon" class="size-4 flex-none" aria-hidden="true" />{{ text }}<slot
  /></span>
</template>
