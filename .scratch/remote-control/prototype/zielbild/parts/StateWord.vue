<script setup lang="ts">
/** Ein Stand als Wort mit Zeichen und Farbe; ohne Farbe bleibt er lesbar. `quiet` für Zeilen, sonst als Plakette. */
defineProps<{ word: { label: string; color: string; icon: string }; quiet?: boolean }>()
const tones: Record<string, string> = {
  warning: 'text-warning',
  info: 'text-info',
  success: 'text-success',
  error: 'text-error',
  neutral: 'text-muted',
  primary: 'text-primary'
}
</script>

<template>
  <span v-if="quiet" class="inline-flex shrink-0 items-center gap-1 text-sm font-semibold" :class="tones[word.color]">
    <UIcon :name="word.icon" class="size-4" />{{ word.label }}
  </span>
  <UBadge v-else :color="word.color" :icon="word.icon" size="lg">{{ word.label }}</UBadge>
</template>
