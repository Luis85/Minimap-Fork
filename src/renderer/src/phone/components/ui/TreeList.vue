<script setup lang="ts" generic="Item extends TreeItem">
/**
 * Eine Liste als Baum mit Auf- und Zuklappen (remote-control/317). Was in einer Zeile steht und was sich mit ihr tun
 * lässt, bekommt sie übergeben; sie weiß nichts darüber.
 */
import { ChevronRight } from '@lucide/vue'
import { computed } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import type { TreeItem, TreeRow } from '../../tree-list'

const props = defineProps<{
  rows: TreeRow<Item>[]
  /** Wie die Zeile heißt, für Vorleser. */
  nameOf: (item: Item) => string
}>()
defineEmits<{ fold: [id: string] }>()
defineSlots<{
  row(line: TreeRow<Item>): unknown
  /** Rechts neben der Zeile. */
  menu?(line: TreeRow<Item>): unknown
}>()
const t = useRemoteText()
/** Ab der fünften Ebene wächst der Einzug nicht weiter: Der Titel bleibt lesbar. */
const DEEPEST = 3
const STEP = 18
/** Ohne einen einzigen Baum braucht niemand den Platz für den Pfeil. */
const nested = computed(() => props.rows.some(({ below }) => below.length > 0))
</script>

<template>
  <ul class="-mx-2 my-0 list-none p-0">
    <li
      v-for="line in rows"
      :key="line.item.id"
      class="flex items-start rounded-lg"
      :aria-level="nested ? line.depth + 1 : undefined"
      :style="{ paddingLeft: `${Math.min(line.depth, DEEPEST) * STEP}px` }"
    >
      <template v-if="nested">
        <!-- Schmal im Bild, für den Finger breiter. -->
        <button
          v-if="line.below.length"
          type="button"
          data-slot="fold"
          class="relative z-1 -mr-3 grid h-11 w-8 flex-none cursor-pointer place-items-center rounded-lg text-muted before:absolute before:inset-y-0 before:-inset-x-1.5"
          :aria-expanded="!line.shut"
          :aria-label="t.pulls.row.above(nameOf(line.item))"
          @click="$emit('fold', line.item.id)"
        >
          <ChevronRight class="size-4.5" :class="{ 'rotate-90': !line.shut }" aria-hidden="true" />
        </button>
        <span v-else class="-mr-3 w-8 flex-none" />
      </template>
      <div class="min-w-0 flex-1"><slot name="row" v-bind="line" /></div>
      <slot name="menu" v-bind="line" />
    </li>
  </ul>
</template>
