<script setup lang="ts">
/** Eine Zeile einer Liste: Zeichen, Titel, darunter leise Angaben, rechts ein Pfeil. Die ganze Zeile öffnet. */
import { ChevronRight } from '@lucide/vue'
import { useTemplateRef, type Component } from 'vue'
import { useRowFocus } from '../../composables/use-view-focus'

const { row = '' } = defineProps<{
  title: string
  icon?: Component
  /** Titel und Angaben haben je genau eine Zeile; Vorleser hören sie ganz. */
  single?: boolean
  /** Ohne Pfeil: Daneben steht noch etwas. */
  plain?: boolean
  /** Eine Überschrift über weiteren Zeilen: niedriger und leiser. */
  heading?: boolean
  /** Kräftiger (`new`) oder feiner (`seen`) als sonst. Beide laufen gleich breit: Der Wechsel bricht keine Zeile um. */
  tone?: 'new' | 'seen'
  /** Die Kennung, mit der die geöffnete Ansicht hierher zurückkehrt. */
  row?: string
}>()
/** `default`: höchstens drei Angaben, zuerst der Stand. `mark`: ein eigenes Zeichen statt `icon`. `note`: eine Zeile darunter. */
const slots = defineSlots<{ default?(): unknown; mark?(): unknown; note?(): unknown }>()
useRowFocus(useTemplateRef('button'), () => row)
</script>

<template>
  <button
    ref="button"
    type="button"
    data-slot="row"
    :class="heading ? 'min-h-11' : 'min-h-14'"
    class="flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left focus-visible:-outline-offset-2 disabled:cursor-default disabled:opacity-60"
  >
    <span v-if="slots.mark" class="mt-px flex-none self-start"><slot name="mark" /></span>
    <component :is="icon" v-else-if="icon" class="size-5 flex-none text-muted" aria-hidden="true" />
    <span class="min-w-0 flex-1">
      <span
        data-slot="row-title"
        class="leading-snug"
        :class="[
          tone ? 'font-medium' : 'font-semibold',
          tone === 'new' && 'text-highlighted [-webkit-text-stroke:0.05em]',
          tone === 'seen' && 'text-toned',
          single ? 'block truncate' : 'line-clamp-2 wrap-anywhere',
          heading ? 'text-sm text-muted' : 'text-[15px]'
        ]"
        >{{ title }}</span
      >
      <span
        v-if="slots.default"
        data-slot="row-meta"
        class="mt-0.5 flex items-center gap-x-2.5 gap-y-0.5 text-sm text-muted"
        :class="{ 'flex-wrap': !single }"
        ><slot
      /></span>
      <slot name="note" />
    </span>
    <ChevronRight v-if="!plain" class="size-5 flex-none text-dimmed" aria-hidden="true" />
  </button>
</template>
