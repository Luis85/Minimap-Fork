<script setup lang="ts">
/** Die letzten Läufe eines Checks, die jüngsten zuerst; `latest`: nur wie der letzte endete. */
import { computed } from 'vue'
import type { RemoteCheck } from '../../../../../shared/remote/checks'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { durationWord } from '../../../costs/format'
import { formatMoment } from '../../../util/format'
import { useRemoteText } from '../../composables/use-remote-text'
import { neverRunLook, runLooks } from '../../state-looks'
import StateWord from '../ui/StateWord.vue'

const props = defineProps<{
  runs: RemoteCheck['runs']
  latest?: boolean
  /** Ein Mensch entscheidet; eine Dauer sagt dann nichts. */ manual?: boolean
}>()
const t = useRemoteText()
const messages = usePrMessages()
const rows = computed(() =>
  props.runs.map(({ run, state, startedAt, durationMs }) => ({
    ...{ run, look: runLooks[state], text: messages.value.prChecks.local.states[state], when: formatMoment(startedAt) },
    took: props.manual || state === 'running' || state === 'held' ? '' : durationWord(durationMs)
  }))
)
const last = computed(() => rows.value[0])
</script>

<template>
  <p v-if="latest" class="m-0 flex flex-wrap items-center gap-x-2.5 pt-3">
    <StateWord :look="last?.look ?? neverRunLook" :text="last?.text ?? t.checks.never" />
    <template v-if="last"><span>{{ last.when }}</span><span>{{ last.took }}</span></template>
  </p>
  <section v-else-if="rows.length" data-slot="runs">
    <h2 class="mt-6 mb-1 text-sm font-semibold text-muted">{{ t.checks.runs }}</h2>
    <ul class="m-0 list-none p-0">
      <li v-for="row in rows" :key="row.run" class="flex min-h-11 items-center justify-between gap-3">
        <span>{{ row.when }}</span>
        <span class="flex items-center gap-2.5 text-sm text-muted"
          ><StateWord :look="row.look" :text="row.text" />{{ row.took }}</span
        >
      </li>
    </ul>
  </section>
</template>
