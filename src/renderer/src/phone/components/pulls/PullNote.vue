<script setup lang="ts">
/** Eine kurze Zeile in der Details-Box (remote-control/532): was ansteht, mit dem Weg zum Ausführlichen. */
import { ChevronRight } from '@lucide/vue'
import type { StateLook } from '../../state-looks'
import StateWord from '../ui/StateWord.vue'

defineProps<{
  look: StateLook
  text: string
  /** Eine Zeile darunter, gekürzt. */
  about?: string | undefined
}>()
</script>

<template>
  <button
    type="button"
    data-slot="note"
    class="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-1 text-left focus-visible:-outline-offset-2"
  >
    <span class="min-w-0 flex-1"
      ><StateWord :look="look" :text="text" /><span v-if="about" class="block truncate text-sm">{{ about }}</span></span
    >
    <ChevronRight class="size-5 flex-none text-dimmed" aria-hidden="true" />
  </button>
</template>
