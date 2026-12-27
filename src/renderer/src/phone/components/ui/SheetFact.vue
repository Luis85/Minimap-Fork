<script setup lang="ts">
/** Eine Angabe in einem Abschnitt (`SheetGroup.vue`), gehört in ein `dl`: links ihr Name, rechts der Wert. */
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{
  name: string
  /** Fehlt, wo ihn niemand kennt. */
  value: string | undefined
  /** Steht klein unter dem Wert. */
  note?: string | undefined
}>()
/** Statt des Werts, etwa ein Weg dorthin. */
defineSlots<{ default?(): unknown }>()
const t = useRemoteText()
</script>

<template>
  <div class="flex min-h-11 items-center justify-between gap-4 py-1.5 text-[15px]">
    <dt class="flex-none text-muted">{{ name }}</dt>
    <dd class="m-0 min-w-0 text-right wrap-anywhere tabular-nums">
      <slot>{{ value ?? t.about.unknown }}</slot>
      <small v-if="note" class="block text-xs text-muted">{{ note }}</small>
    </dd>
  </div>
</template>
