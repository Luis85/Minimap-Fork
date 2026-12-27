<script setup lang="ts">
/** Ein Stand als Wort mit Zeichen und Farbe; ohne Farbe bleibt er lesbar. In engen Zeilen nur das Zeichen (`mark`). */
import type { StateLook } from '../../state-looks'

defineProps<{
  look: StateLook
  text: string
  /** Nur das Zeichen ist zu sehen, das Wort hören Vorleser. */
  mark?: boolean
}>()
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
    class="relative inline-flex flex-none items-center gap-1 text-sm font-semibold whitespace-nowrap"
    :class="tones[look.tone]"
    ><component :is="look.icon" class="size-4 flex-none" aria-hidden="true" /><span :class="{ 'sr-only': mark }">{{
      text
    }}</span
    ><slot
  /></span>
</template>
