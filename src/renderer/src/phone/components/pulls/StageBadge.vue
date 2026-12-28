<script setup lang="ts">
/**
 * Die Stufe eines Pull Requests als Wort auf ihrem Ton (remote-control/279). Die Töne sind die des Workflow-Boards und
 * stehen nur hier; Violett fehlt, weil es bei Pull Requests „gemergt“ heißt.
 */
import { usePrMessages } from '../../../composables/use-pr-messages'
import type { RemotePull } from '../../../../../shared/remote/pulls'

type Stage = NonNullable<RemotePull['stage']>

defineProps<{ stage: Stage }>()
const messages = usePrMessages()
const tones: Record<Stage, string> = {
  ideation: 'bg-(--stage-slate)/16 text-(--stage-slate)',
  design: 'bg-(--stage-orchid)/16 text-(--stage-orchid)',
  refinement: 'bg-(--stage-stone)/16 text-(--stage-stone)',
  'in-development': 'bg-(--stage-teal)/16 text-(--stage-teal)',
  'in-review': 'bg-(--stage-sky)/16 text-(--stage-sky)'
}
</script>

<template>
  <span
    data-slot="stage"
    class="flex-none rounded-full px-2 text-xs leading-5 font-semibold whitespace-nowrap"
    :class="tones[stage]"
    >{{ messages.pullRequests.stages[stage] }}</span
  >
</template>
