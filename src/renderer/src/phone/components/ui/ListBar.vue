<script setup lang="ts" generic="Sort extends string">
/** Die Knöpfe über einer Liste (remote-control/317): Sortierung, der Schalter für das, was dich braucht, dahinter weitere Filter. Bei 390 px passen vier nebeneinander. */
import UButton from '@nuxt/ui/components/Button.vue'
import { useRemoteText } from '../../composables/use-remote-text'
import FilterChip from './FilterChip.vue'

defineProps<{
  /** `short` steht im Knopf, `name` in der Auswahl. */
  sorts: { value: Sort; name: string; short: string }[]
  /** Wie viele dich brauchen; bei keinem fehlt der Schalter. */
  waiting: number
}>()
const sort = defineModel<Sort>('sort', { required: true })
const on = defineModel<boolean>('on', { required: true })
/** `first`: vor der Sortierung. */
defineSlots<{ default?(): unknown; first?(): unknown }>()
const t = useRemoteText()
</script>

<template>
  <div class="chips gap-[5px]! px-2.5!" role="group" :aria-label="t.pulls.filter.name">
    <slot name="first" />
    <FilterChip
      :label="t.pulls.filter.sort"
      :value="sort"
      :options="sorts"
      tight
      always
      named
      @pick="$event && (sort = $event)"
    />
    <UButton
      v-if="waiting"
      class="h-11 flex-none rounded-full px-2 text-sm whitespace-nowrap"
      :color="on ? 'primary' : 'neutral'"
      :variant="on ? 'subtle' : 'outline'"
      :aria-pressed="on"
      @click="on = !on"
      >{{ t.pulls.filter.waiting }} · {{ waiting }}</UButton
    >
    <slot />
  </div>
</template>
