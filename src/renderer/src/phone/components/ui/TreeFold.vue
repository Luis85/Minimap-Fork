<script setup lang="ts">
/** Der Pfeil vor einer Zeile im Baum, der auf- und zuklappt, was darunter steht; ohne etwas darunter nur sein Platz. */
import { ChevronRight } from '@lucide/vue'

defineProps<{ foldable: boolean; shut: boolean; label: string }>()
defineEmits<{ fold: [] }>()
</script>

<template>
  <button
    v-if="foldable"
    type="button"
    data-slot="fold"
    class="relative z-1 -mr-3 grid h-11 w-8 flex-none cursor-pointer place-items-center rounded-lg text-muted before:absolute before:inset-y-0 before:-inset-x-1.5"
    :aria-expanded="!shut"
    :aria-label="label"
    @click="$emit('fold')"
  >
    <!-- Schmal im Bild, für den Finger breiter. -->
    <ChevronRight class="size-4.5" :class="{ 'rotate-90': !shut }" aria-hidden="true" />
  </button>
  <span v-else class="-mr-3 w-8 flex-none" />
</template>
