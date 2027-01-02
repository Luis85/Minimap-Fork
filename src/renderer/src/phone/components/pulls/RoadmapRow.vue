<script setup lang="ts">
/** Eine Roadmap-Zeile mit ihren Hinweisen, beim nächsten Release auch mit den bekannten Ticketzahlen. */
import { Hourglass } from '@lucide/vue'
import { computed } from 'vue'
import type { Roadmap } from '../../api/roadmap'
import { useRemoteText } from '../../composables/use-remote-text'
import RowButton from '../ui/RowButton.vue'

const props = defineProps<{
  item: Roadmap['sections'][number]['undertakings'][number]
  counts?: { done: number; total: number; review: number; partial: boolean } | undefined
  hint?: string | undefined
}>()
defineEmits<{ open: [trigger: HTMLElement] }>()
const t = useRemoteText()
const words = computed(() => t.value.pulls.roadmap)
const bar = computed(() => {
  const { counts } = props
  return counts && counts.total > 0 && !counts.partial ? counts : undefined
})
</script>

<template>
  <RowButton
    :title="item.title || words.untitled"
    aria-haspopup="dialog"
    :class="
      (counts || hint) &&
      'relative rounded-2xl! border border-accented bg-muted py-3! [&>svg]:absolute [&>svg]:top-3 [&>svg]:right-3 [&_[data-slot=row-title]]:pe-7 [&_[data-slot=row-title]]:text-lg!'
    "
    @click="$emit('open', $event.currentTarget as HTMLElement)"
  >
    <template #note>
      <progress
        v-if="bar"
        class="mt-2 block h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-accented [&::-moz-progress-bar]:bg-success [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-success"
        :value="bar.done"
        :max="bar.total"
        aria-hidden="true"
      />
      <span v-if="counts" class="mt-1 flex flex-wrap gap-x-3 text-sm text-muted tabular-nums">
        <span>{{ words.closed(counts.done, counts.total) }}</span>
        <span>{{ words.review(counts.review) }}</span>
      </span>
      <span v-if="counts?.partial" class="block text-sm text-warning">{{ words.partial }}</span>
      <span v-if="hint" class="mt-1 block text-sm text-warning">{{ hint }}</span>
      <span v-if="item.decision.kind === 'proposed'" class="mt-0.5 block text-sm text-muted">{{ words.proposed }}</span>
      <span v-if="item.waitsFor" class="mt-1 flex items-start gap-1.5 text-sm wrap-anywhere">
        <Hourglass class="mt-0.5 size-4 flex-none text-muted" aria-hidden="true" />
        <span>{{ words.waitsFor }} {{ item.waitsFor }}</span>
      </span>
    </template>
  </RowButton>
</template>
