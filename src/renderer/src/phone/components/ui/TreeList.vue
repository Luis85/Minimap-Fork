<script setup lang="ts" generic="Item extends TreeItem">
/**
 * Eine Liste als Baum mit Auf- und Zuklappen (remote-control/317), deren Zeilen sich nach langem Druck umstellen und
 * unterordnen lassen (318). Was in einer Zeile steht und was sich mit ihr tun lässt, bekommt sie übergeben; sie weiß nichts
 * darüber.
 */
import { ChevronRight } from '@lucide/vue'
import { computed, shallowRef, useTemplateRef } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { NESTED, useRowDrag } from '../../composables/use-row-drag'
import type { TreeItem, TreeRow, TreeSpot } from '../../tree-list'

const props = defineProps<{
  rows: TreeRow<Item>[]
  /** Wie die Zeile heißt, für Vorleser. */
  nameOf: (item: Item) => string
  /** Ob sich die Zeilen gerade umstellen lassen. */
  movable?: boolean
  /** Umstellen geht nur neben Zeilen mit demselben Platz; wer keinen hat, bleibt stehen (327). */
  slotOf?: (item: Item) => string | undefined
  /** Die Ordnung steht fest: Ein langer Druck meldet `locked`, statt etwas anzuheben. */
  fixed?: boolean
  /** Für tiefe Bäume: kleinere Schritte beim Einzug, dafür eine Ebene mehr. */
  dense?: boolean
}>()
const emit = defineEmits<{ fold: [id: string]; move: [id: string, spot: TreeSpot]; locked: [] }>()
defineSlots<{
  /** `lifted`: Sie hängt am Finger, samt allem darunter. */
  row(line: TreeRow<Item> & { lifted: boolean }): unknown
  /** Rechts neben der Zeile. */
  menu?(line: TreeRow<Item>): unknown
}>()
const t = useRemoteText()
/** Ab der fünften Ebene (dicht: der sechsten) wächst der Einzug nicht weiter: Der Titel bleibt lesbar. */
const indent = (depth: number): string =>
  props.dense ? `${Math.min(depth, 4) * 14}px` : `${Math.min(depth, 3) * 18}px`
/** Unter dem Finger verschiebt kein neuer Stand etwas. */
const kept = shallowRef<TreeRow<Item>[]>()
const lines = computed(() => kept.value ?? props.rows)
/** Ohne einen einzigen Baum braucht niemand den Platz für den Pfeil. */
const nested = computed(() => lines.value.some(({ below }) => below.length > 0))
const { drag, press, swallow, quiet, shiftOf, carried, gap } = useRowDrag(useTemplateRef('list'), {
  held: (on) => (kept.value = on ? props.rows : undefined),
  drop(from, { spot: { how, at } }) {
    const [own, beside] = [lines.value[from], lines.value[at]]
    if (own && beside) emit('move', own.item.id, { how, at: beside.item.id })
  },
  ready() {
    if (props.fixed) emit('locked')
    return !props.fixed
  },
  depths: () => lines.value.map(({ depth }) => depth),
  slots: props.slotOf && (() => lines.value.map(({ item }) => props.slotOf?.(item)))
})
/** Was Loslassen täte, wenn sich ändert, unter wem die Zeile steht. */
const change = computed(() => {
  const now = drag.value
  if (!now?.landing.spot) return undefined
  const { under } = now.landing
  const home = lines.value.findLastIndex(
    ({ depth }, at) => at < now.from && depth < (lines.value[now.from]?.depth ?? 0)
  )
  if ((under ?? -1) === home) return undefined
  return under === undefined ? t.value.pulls.order.free : t.value.pulls.order.nest
})
/** Die Zeile, unter die sie gerade fiele. */
const target = computed(() => (drag.value?.landing.spot?.how === 'into' ? drag.value.landing.under : undefined))
/** Als Karte beginnt sie auf ihrer Ebene; rückt sie ein, wird sie schmaler, statt über den Rand zu ragen. */
const liftedBy = (depth: number) => ({
  marginLeft: indent(depth),
  marginRight: target.value === undefined ? undefined : `${NESTED}px`
})
</script>

<template>
  <ul
    ref="list"
    class="relative -mx-2 my-0 list-none p-0"
    :class="{ 'select-none [-webkit-touch-callout:none]': movable || fixed }"
    @click.capture="swallow"
    @contextmenu="quiet"
  >
    <li
      v-for="(line, at) in lines"
      :key="line.item.id"
      class="flex items-start rounded-lg"
      :class="[
        drag?.from === at && 'relative z-2 bg-accented ring-2 ring-primary',
        drag && drag.from !== at && 'motion-safe:transition-transform motion-safe:duration-150',
        carried(at) && 'invisible',
        target === at && 'bg-elevated ring-2 ring-accented'
      ]"
      :aria-level="nested ? line.depth + 1 : undefined"
      :style="[
        drag?.from === at ? liftedBy(line.depth) : { paddingLeft: indent(line.depth) },
        { transform: shiftOf(at) }
      ]"
      :data-lifted="drag?.from === at ? '' : undefined"
      @pointerdown="(movable || fixed) && press($event, at)"
    >
      <span
        v-if="drag?.from === at && change"
        data-slot="change"
        class="absolute -top-3 right-3 rounded-md bg-primary px-2 py-0.5 text-sm font-semibold text-inverted"
        >{{ change }}</span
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
      <div class="min-w-0 flex-1"><slot name="row" v-bind="line" :lifted="drag?.from === at" /></div>
      <slot name="menu" v-bind="line" />
    </li>
    <li
      v-if="gap"
      data-slot="gap"
      class="pointer-events-none absolute right-0 rounded-lg border border-dashed border-primary"
      :style="{ top: `${gap.top}px`, height: `${gap.height}px`, left: indent(gap.depth) }"
      aria-hidden="true"
    />
  </ul>
</template>
