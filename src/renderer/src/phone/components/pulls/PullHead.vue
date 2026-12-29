<script setup lang="ts">
/** Unter dem Titel des geöffneten Pull Requests: Status und Stufe wie in der Liste, dazu Schaden an der Akte, CI und Alter. */
import { computed } from 'vue'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'
import { pullNumber, pullStatus, stateWords } from '../../pulls/pull-words'
import AgeWord from '../ui/AgeWord.vue'
import StateWord from '../ui/StateWord.vue'
import PullStatus from './PullStatus.vue'
import StageBadge from './StageBadge.vue'

const props = defineProps<{
  pull: RemotePull
  /** Aus eben gelesenen Prüfungen, sonst aus der Liste. */
  ci: RemotePull['ci']
  /** So alt ist, was hier steht; fehlt, wenn es frisch ist. */
  agoMs: number | undefined
}>()
const t = useRemoteText()
const messages = usePrMessages()
/** Was ihn blockiert, steht in der Übersicht. */
const states = computed(() => {
  const { ci, pull } = props
  return stateWords({ ...pull, ...(ci && { ci }) }, messages.value.pullRequests, t.value.pulls.ci)
})
</script>

<template>
  <p data-slot="pull-state" class="m-0 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
    <PullStatus :status="pullStatus(pull)" />
    <span v-if="pull.number !== undefined">{{ pullNumber(pull) }}</span>
    <!-- Das Zeichen davor sagt es Vorlesern. -->
    <span v-if="pull.done" class="flex-none" aria-hidden="true">{{ t.pulls.status[pull.done] }}</span>
    <StageBadge v-else-if="pull.stage" :stage="pull.stage" />
    <StateWord v-for="{ text, look } in states" :key="text" :look="look" :text="text" />
    <AgeWord v-if="agoMs !== undefined" :ms="agoMs" />
  </p>
</template>
