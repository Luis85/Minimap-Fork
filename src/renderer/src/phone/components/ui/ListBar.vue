<script setup lang="ts" generic="Sort extends string">
/**
 * Die Knöpfe über einer Liste (remote-control/317): Sortierung, der Schalter für das, was dich braucht, dahinter weitere
 * Filter. Passen sie nicht nebeneinander, lässt sich die Reihe seitlich schieben (342).
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { ArrowDownUp, CircleAlert } from '@lucide/vue'
import { nextTick } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import FilterChip from './FilterChip.vue'

defineProps<{
  sorts: { value: Sort; name: string }[]
  /** Wie viele dich brauchen; bei keinem fehlt der Schalter. */
  waiting: number
}>()
const sort = defineModel<Sort>('sort', { required: true })
const on = defineModel<boolean>('on', { required: true })
/** `first`: vor der Sortierung. */
defineSlots<{ default?(): unknown; first?(): unknown }>()
const t = useRemoteText()
/** Mit einem längeren Wort ragte der eben gewählte Knopf sonst aus dem Bild. */
async function keep({ target }: Event): Promise<void> {
  await nextTick()
  if (target instanceof HTMLElement) target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
</script>

<template>
  <div class="chips" role="group" :aria-label="t.pulls.filter.name" @change="keep">
    <slot name="first" />
    <FilterChip
      v-if="sorts.length"
      :label="t.pulls.filter.sort"
      :value="sort"
      :options="sorts"
      always
      named
      @pick="$event && (sort = $event)"
    >
      <template #icon><ArrowDownUp :size="16" aria-hidden="true" /></template>
    </FilterChip>
    <UButton
      v-if="waiting"
      class="flex-none"
      :icon="CircleAlert"
      :ui="{ leadingIcon: 'size-4' }"
      :color="on ? 'primary' : 'neutral'"
      :variant="on ? 'subtle' : 'outline'"
      :aria-pressed="on"
      @click="on = !on"
      >{{ t.pulls.filter.waiting }} · {{ waiting }}</UButton
    >
    <slot />
  </div>
</template>
