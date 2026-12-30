<script setup lang="ts">
/**
 * Oben in der Übersicht eines Pull Requests, was gerade ansteht: was dich braucht mit dem Schritt dazu (320), der Autopilot,
 * was ihn blockiert, dann die Chats dazu.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { Lock } from '@lucide/vue'
import { computed } from 'vue'
import type { RemoteRequest, RemoteRow } from '../../../../../shared/remote'
import { pullWaits, type RemotePull } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import FailedChecks from './FailedChecks.vue'
import HandoverState from '../ui/HandoverState.vue'
import PullNeed from './PullNeed.vue'
import PullSessions from './PullSessions.vue'
import RequestCard from '../chat/RequestCard.vue'

const props = defineProps<{
  pull: RemotePull
  /** Ob dieses Gerät übergeben und zurücknehmen darf. */
  allowed: boolean
  locked: boolean
  /** Die Frage des Autopiloten. */
  question: Pick<RemoteRequest, 'kind' | 'subject' | 'choices'> | undefined
  /** Die Namen der Prüfungen, die fehlschlugen; leer, solange nur bekannt ist, dass die CI rot ist. */
  failed: string[] | undefined
  /** Die Einzelheiten sind noch unterwegs. */
  loading: boolean
  /** Ob jemand hier einen Auftrag bekäme und das Eingabefeld ihn gerade annimmt. */
  solve: 'ready' | 'waits' | undefined
  sessions: RemoteRow[]
}>()
defineEmits<{ hand: [move: 'take-back' | 'resume']; checks: []; open: [row: RemoteRow]; solve: [] }>()
const t = useRemoteText()
const waits = computed(() => {
  const now = pullWaits(props.pull)
  // Auf die Frage des Autopiloten antwortet man an seinem Stand.
  return now === 'answer' && props.pull.handover ? undefined : now
})
/** Fertig bis auf deinen Schritt bei der Plattform. */
const closing = computed(() => {
  if (waits.value !== 'review' && waits.value !== 'merge') return undefined
  const { row, acceptAt, openAt } = t.value.pulls
  const words = waits.value === 'merge' ? acceptAt : openAt
  return { text: row.waits[waits.value], word: words[props.pull.platform ?? 'github'] }
})
const blocked = computed(() => {
  const { blocked: held, blockers } = props.pull
  if (!held) return undefined
  return blockers.length ? t.value.pulls.blockedBy(blockers.join(', ')) : t.value.pulls.blocked
})
/** Der Chat, der auf dich wartet. */
const asking = computed(() => props.sessions.find(({ status }) => status === 'needs-you'))
/** Die gewählte Antwort auf die Frage. */
const picked = defineModel<string>('picked', { required: true })
</script>

<template>
  <div v-if="pull.handover" class="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1">
    <HandoverState
      :state="pull.handover"
      :allowed="allowed"
      :locked="locked"
      @back="$emit('hand', 'take-back')"
      @resume="$emit('hand', 'resume')"
    />
  </div>
  <RequestCard v-if="question" v-model="picked" :request="question" />
  <FailedChecks v-if="failed" :names="failed" :loading="loading" @open="$emit('checks')" />
  <PullNeed v-if="waits === 'answer'" :text="t.pulls.row.waits.answer">
    <UButton v-if="asking" block @click="$emit('open', asking)">{{ t.reply }}</UButton>
  </PullNeed>
  <PullNeed v-else-if="waits === 'conflict'" :text="t.pulls.row.waits.conflict">
    <UButton v-if="solve" block :disabled="solve === 'waits'" @click="$emit('solve')">{{ t.pulls.suggestFix }}</UButton>
  </PullNeed>
  <PullNeed v-else-if="closing" :text="closing.text" ready>
    <!-- Übernehmen geht am Handy noch nicht (322). -->
    <UButton v-if="pull.url" block class="no-underline" :href="pull.url" external rel="noreferrer">{{
      closing.word
    }}</UButton>
  </PullNeed>
  <p
    v-if="blocked"
    data-slot="blocked"
    class="mt-2 mb-0 flex items-start gap-2 rounded-xl border border-default bg-elevated px-4 py-3 wrap-anywhere"
  >
    <Lock class="mt-0.5 size-5 flex-none text-muted" aria-hidden="true" />{{ blocked }}
  </p>
  <PullSessions v-if="sessions.length" :sessions="sessions" @open="$emit('open', $event)" />
</template>
