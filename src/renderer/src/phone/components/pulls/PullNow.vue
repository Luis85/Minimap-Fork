<script setup lang="ts">
/** Oben in der Übersicht eines Pull Requests, was gerade ansteht: der Autopilot, seine Frage, rote Prüfungen, was ihn blockiert, und die Sessions dazu. */
import { Lock } from '@lucide/vue'
import type { RemoteRequest, RemoteRow } from '../../../../../shared/remote'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import FailedChecks from './FailedChecks.vue'
import HandoverState from '../ui/HandoverState.vue'
import PullSessions from './PullSessions.vue'
import RequestCard from '../chat/RequestCard.vue'

defineProps<{
  handover: RemotePull['handover']
  /** Ob dieses Gerät übergeben und zurücknehmen darf. */
  allowed: boolean
  locked: boolean
  /** Die Frage des Autopiloten. */
  question: Pick<RemoteRequest, 'kind' | 'subject' | 'choices'> | undefined
  /** Die Namen der Prüfungen, die fehlschlugen; leer, solange nur bekannt ist, dass die CI rot ist. */
  failed: string[] | undefined
  /** Wovon er abhängt, manchmal ohne Namen; fehlt, wenn ihn nichts blockiert. */
  blockers: string[] | undefined
  sessions: RemoteRow[]
}>()
defineEmits<{ hand: [move: 'take-back' | 'resume']; checks: []; open: [row: RemoteRow] }>()
const t = useRemoteText()
/** Die gewählte Antwort auf die Frage. */
const picked = defineModel<string>('picked', { required: true })
</script>

<template>
  <div v-if="handover" class="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1">
    <HandoverState
      :state="handover"
      :allowed="allowed"
      :locked="locked"
      @back="$emit('hand', 'take-back')"
      @resume="$emit('hand', 'resume')"
    />
  </div>
  <RequestCard v-if="question" v-model="picked" :request="question" />
  <FailedChecks v-if="failed" :names="failed" @open="$emit('checks')" />
  <p
    v-if="blockers"
    data-slot="blocked"
    class="mt-2 mb-0 flex items-start gap-2 rounded-xl border border-default bg-elevated px-4 py-3 wrap-anywhere"
  >
    <Lock class="mt-0.5 size-5 flex-none text-muted" aria-hidden="true" />{{
      blockers.length ? t.pulls.blockedBy(blockers.join(', ')) : t.pulls.blocked
    }}
  </p>
  <PullSessions v-if="sessions.length" :sessions="sessions" @open="$emit('open', $event)" />
</template>
