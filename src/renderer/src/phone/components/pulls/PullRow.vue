<script setup lang="ts">
/**
 * Eine Zeile des Backlogs: Status und Titel, darunter Nummer, Stufe, das Zeichen für den Stand der Prüfungen (328) und
 * die letzte Aktivität. Eine dritte Zeile steht nur da, wenn es etwas Besonderes gibt, und nennt genau eines
 * (remote-control/315). Alles Weitere steht im geöffneten.
 */
import { computed } from 'vue'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'
import { pullNote } from '../../pulls/pull-note'
import { ciLook, pullNumber, pullStatus } from '../../pulls/pull-words'
import AgeWord from '../ui/AgeWord.vue'
import RowButton from '../ui/RowButton.vue'
import StateWord from '../ui/StateWord.vue'
import PullStatus from './PullStatus.vue'
import StageBadge from './StageBadge.vue'

const props = defineProps<{
  pull: RemotePull
  /** Ein Chat dazu arbeitet gerade. */
  working?: boolean
  /** Keine Überschrift nennt das Projekt. */
  named?: boolean
}>()
const t = useRemoteText()
const messages = usePrMessages()
const note = computed(() => pullNote(props.pull, props.working, messages.value.pullRequests, t.value.pulls))
const tones = { yours: 'text-warning', broken: 'text-error', quiet: 'text-muted' }
</script>

<template>
  <RowButton :title="pull.title" :row="pull.id" single plain class="aria-[current]:bg-elevated">
    <template #mark><PullStatus :status="pullStatus(pull)" /></template>
    <span v-if="named" class="min-w-0 truncate">{{ pull.project }}</span>
    <span class="flex-none">{{ pullNumber(pull) ?? t.pulls.row.noNumber }}</span>
    <StageBadge v-if="pull.stage" :stage="pull.stage" />
    <StateWord v-if="pull.ci" mark :look="ciLook(pull.ci)" :text="t.pulls.ci[pull.ci]" />
    <AgeWord v-if="pull.quietMs !== undefined" class="min-w-0 truncate" :ms="pull.quietMs" />
    <template v-if="note" #note>
      <span data-slot="row-note" class="mt-0.5 flex items-start gap-1.5 text-sm" :class="tones[note.tone]"
        ><component :is="note.icon" class="mt-0.5 size-4 flex-none" aria-hidden="true" /><span
          class="line-clamp-2 min-w-0 wrap-anywhere"
          >{{ note.text }}</span
        ></span
      >
    </template>
  </RowButton>
</template>
