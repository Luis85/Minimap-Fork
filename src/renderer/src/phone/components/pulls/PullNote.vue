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
  /** Führt nirgendwohin: nur zum Lesen. */
  still?: boolean
}>()
</script>

<template>
  <component
    :is="still ? 'div' : 'button'"
    :type="still ? undefined : 'button'"
    data-slot="note"
    class="flex min-h-11 w-full items-center gap-3 rounded-lg border-0 bg-transparent px-3 py-1 text-left text-default focus-visible:-outline-offset-2"
    :class="{ 'cursor-pointer': !still }"
  >
    <span class="min-w-0 flex-1"
      ><StateWord :look="look" :text="text" /><span v-if="about" class="block truncate text-sm">{{ about }}</span></span
    >
    <ChevronRight v-if="!still" class="size-5 flex-none text-dimmed" aria-hidden="true" />
  </component>
</template>
