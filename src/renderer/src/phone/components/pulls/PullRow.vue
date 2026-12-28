<script setup lang="ts">
/**
 * Eine Zeile des Backlogs: Status und Titel, darunter Nummer, Stufe, das Zeichen für den Stand der Prüfungen (328) und
 * die letzte Aktivität. Eine dritte Zeile steht nur da, wenn es etwas Besonderes gibt, und nennt genau eines
 * (remote-control/315). Alles Weitere steht im geöffneten.
 */
import { computed } from 'vue'
import { CornerDownRight } from '@lucide/vue'
import { pullNeedsYou, type RemotePull } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import { useRemoteText } from '../../composables/use-remote-text'
import { pullNote } from '../../pulls/pull-note'
import { ciLook, pullNumber, pullStatus } from '../../pulls/pull-words'
import AgeWord from '../ui/AgeWord.vue'
import RowButton from '../ui/RowButton.vue'
import RowNote from '../ui/RowNote.vue'
import StateWord from '../ui/StateWord.vue'
import PullStatus from './PullStatus.vue'
import StageBadge from './StageBadge.vue'

const props = defineProps<{
  pull: RemotePull
  /** Keine Überschrift nennt das Projekt. */
  named?: boolean
  /** Was zugeklappt unter ihm steht. */
  hidden?: RemotePull[]
  /** So viele hängen beim Ziehen mit an ihm. */
  carried?: number
  /** In einer gefilterten Liste: unter wem er sonst steht. */
  above?: RemotePull | undefined
  /** Worauf er aufbaut; steht statt der letzten Aktivität da. */
  onto?: string | undefined
  /** Zu so vielen Features gehört er (325); steht statt der letzten Aktivität da. */
  spans?: number | undefined
  /** Die Kennung der Zeile, wenn er mehrmals dasteht. */
  row?: string | undefined
}>()
const t = useRemoteText()
const messages = usePrMessages()
const count = computed(() => (props.carried ?? 0) || (props.hidden ?? []).length)
/** Steht noch eine Zahl dahinter, weicht das Alter früher. */
const ageLook = computed(() => (count.value ? 'max-[439px]:hidden' : 'max-[359px]:hidden'))
const waitsBelow = computed(() => (props.hidden ?? []).filter(pullNeedsYou).length)
const number = computed(() => pullNumber(props.pull) ?? t.value.pulls.row.noNumber)
const note = computed(() => pullNote(props.pull, messages.value.pullRequests, t.value.pulls, waitsBelow.value))
</script>

<template>
  <!-- Das Ziel bleibt auch auf schmalem Schirm lesbar, dann in einer eigenen Zeile. -->
  <RowButton
    :title="pull.title"
    :row="row ?? pull.id"
    single
    plain
    class="aria-[current]:bg-elevated"
    :class="{ 'max-[359px]:[&_[data-slot=row-meta]]:flex-wrap': onto }"
  >
    <template #mark><PullStatus :status="pullStatus(pull)" /></template>
    <span v-if="named" class="min-w-0 truncate">{{ pull.project }}</span>
    <span class="flex-none">{{ number }}</span>
    <!-- Das Zeichen davor sagt es Vorlesern. -->
    <span v-if="pull.done" class="flex-none" aria-hidden="true">{{ t.pulls.status[pull.done] }}</span>
    <StageBadge v-else-if="pull.stage" :stage="pull.stage" />
    <StateWord v-if="pull.ci" mark :look="ciLook(pull.ci)" :text="t.pulls.ci[pull.ci]" />
    <span v-if="onto" data-slot="row-onto" class="min-w-0 truncate">{{ t.pulls.row.onto(onto) }}</span>
    <span v-else-if="spans" class="min-w-0 truncate">{{ t.pulls.features.count(spans) }}</span>
    <!-- Auf schmalem Schirm reicht der Platz nicht für alles: Von einem Alter bliebe nur ein Zeichen. -->
    <AgeWord v-else-if="pull.quietMs !== undefined" class="min-w-0 truncate" :class="ageLook" :ms="pull.quietMs" />
    <span v-if="count" class="flex-none">{{ t.pulls.row.below(count) }}</span>
    <template v-if="note || above" #note>
      <span v-if="above" data-slot="row-above" class="mt-0.5 flex items-center gap-1.5 text-sm text-muted"
        ><CornerDownRight class="size-4 flex-none" aria-hidden="true" /><span class="min-w-0 truncate">{{
          t.pulls.row.above(above.title)
        }}</span></span
      >
      <RowNote v-if="note" :note="note" />
    </template>
  </RowButton>
</template>
