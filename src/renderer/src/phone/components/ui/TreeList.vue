<script setup lang="ts" generic="Item extends TreeItem">
/**
 * Eine Liste als Baum mit Auf- und Zuklappen (remote-control/317), deren Zeilen sich nach langem Druck umstellen und
 * unterordnen lassen (318). Was in einer Zeile steht und was sich mit ihr tun lässt, bekommt sie übergeben; sie weiß nichts
 * darüber.
 */
import { computed, shallowRef, useTemplateRef } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { NESTED, useRowDrag } from '../../composables/use-row-drag'
import type { TreeItem, TreeRow, TreeSpot } from '../../tree-list'
import TreeFold from './TreeFold.vue'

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
/** Ein langer Druck bewirkt hier etwas. */
const grips = computed(() => props.movable || props.fixed)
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
/** Diese Zeile hängt am Finger. */
const lifts = (at: number): boolean => drag.value?.from === at
const placeAt = (depth: number, at: number) => (lifts(at) ? liftedBy(depth) : { paddingLeft: indent(depth) })
const lookAt = (at: number) => [
  lifts(at) && 'relative z-2 bg-accented ring-2 ring-primary',
  drag.value && !lifts(at) && 'motion-safe:transition-transform motion-safe:duration-150',
  carried(at) && 'invisible',
  target.value === at && 'bg-elevated ring-2 ring-accented'
]
</script>

<template>
  <ul
    ref="list"
    class="relative -mx-2 my-0 list-none p-0"
    :class="{ 'select-none [-webkit-touch-callout:none]': grips }"
    @click.capture="swallow"
    @contextmenu="quiet"
  >
    <li
      v-for="(line, at) in lines"
      :key="line.item.id"
      class="flex items-start rounded-lg"
      :class="lookAt(at)"
      :aria-level="nested ? line.depth + 1 : undefined"
      :style="[placeAt(line.depth, at), { transform: shiftOf(at) }]"
      :data-lifted="lifts(at) ? '' : undefined"
      @pointerdown="grips && press($event, at)"
    >
      <span
        v-if="change && lifts(at)"
        data-slot="change"
        class="absolute -top-3 right-3 rounded-md bg-primary px-2 py-0.5 text-sm font-semibold text-inverted"
        >{{ change }}</span
      >
      <TreeFold
        v-if="nested"
        :foldable="line.below.length > 0"
        :shut="line.shut"
        :label="t.pulls.row.above(nameOf(line.item))"
        @fold="$emit('fold', line.item.id)"
      />
      <div class="min-w-0 flex-1"><slot name="row" v-bind="line" :lifted="lifts(at)" /></div>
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
