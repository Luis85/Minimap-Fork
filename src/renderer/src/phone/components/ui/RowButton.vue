<script setup lang="ts">
/** Eine Zeile einer Liste: Zeichen, Titel, darunter leise Angaben, rechts ein Pfeil. Die ganze Zeile öffnet. */
import { ChevronRight } from '@lucide/vue'
import { useTemplateRef, type Component } from 'vue'
import { useRowFocus } from '../../composables/use-view-focus'

const { row = '' } = defineProps<{
  title: string
  icon?: Component
  /** Ohne Pfeil: Daneben steht noch etwas. */
  plain?: boolean
  /** Die Kennung, mit der die geöffnete Ansicht hierher zurückkehrt. */
  row?: string
}>()
/** Höchstens drei Angaben, zuerst der Stand. */
const slots = defineSlots<{ default?(): unknown }>()
useRowFocus(useTemplateRef('button'), () => row)
</script>

<template>
  <button
    ref="button"
    type="button"
    data-slot="row"
    class="flex min-h-14 w-full min-w-0 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-elevated focus-visible:-outline-offset-2 active:bg-accented disabled:cursor-default disabled:opacity-60"
  >
    <component :is="icon" v-if="icon" class="size-5 flex-none text-muted" aria-hidden="true" />
    <span class="min-w-0 flex-1">
      <span data-slot="row-title" class="line-clamp-2 text-[15px] leading-snug font-semibold wrap-anywhere">{{
        title
      }}</span>
      <span
        v-if="slots.default"
        data-slot="row-meta"
        class="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm text-muted"
        ><slot
      /></span>
    </span>
    <ChevronRight v-if="!plain" class="size-5 flex-none text-dimmed" aria-hidden="true" />
  </button>
</template>
