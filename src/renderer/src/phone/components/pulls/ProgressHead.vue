<script setup lang="ts">
/** Balken und Zahl eines Pull Requests; ein Tipp klappt darunter seine Tickets auf (remote-control/532). */
import { ChevronDown } from '@lucide/vue'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'

defineProps<{
  progress: NonNullable<RemotePull['progress']>
  /** Die Kennung dessen, was aufklappt. */
  controls: string
}>()
const unfolded = defineModel<boolean>({ required: true })
const t = useRemoteText()
</script>

<template>
  <h2 class="m-0">
    <button
      type="button"
      class="-mx-[12px] flex min-h-11 w-[calc(100%+24px)] cursor-pointer items-center gap-3 rounded-lg border-0 bg-transparent px-3 text-left focus-visible:-outline-offset-2"
      :aria-expanded="unfolded"
      :aria-controls="unfolded ? controls : undefined"
      @click="unfolded = !unfolded"
    >
      <span class="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
        <span class="text-base font-semibold text-highlighted">{{ t.pulls.progress.title }}</span>
        <span class="text-sm font-normal text-muted tabular-nums">{{ t.pulls.progress.built(progress) }}</span>
      </span>
      <ChevronDown
        class="size-5 flex-none text-dimmed transition-transform motion-reduce:transition-none"
        :class="{ 'rotate-180': unfolded }"
        aria-hidden="true"
      />
    </button>
  </h2>
  <!-- Die Zahl steht schon im Knopf darüber. -->
  <progress
    class="block h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-accented [&::-moz-progress-bar]:bg-success [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-success"
    :value="progress.built"
    :max="progress.total"
    aria-hidden="true"
  />
</template>
