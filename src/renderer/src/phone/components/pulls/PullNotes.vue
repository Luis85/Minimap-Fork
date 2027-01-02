<script setup lang="ts">
/**
 * Was an einem Pull Request gerade ansteht (320), in der Details-Box als kurze Zeilen (532): die Frage des Autopiloten oder
 * eines Chats, rote Prüfungen und dein nächster Schritt. Ein Tipp führt dorthin, wo es ausführlich steht.
 */
import { CircleAlert, CircleCheck } from '@lucide/vue'
import { computed } from 'vue'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { useRemoteText } from '../../composables/use-remote-text'
import type { PullWait } from '../../pulls/pull-words'
import { chatLooks, checkLooks, pullLooks, type StateLook } from '../../state-looks'
import PullNote from './PullNote.vue'

const props = defineProps<{
  handover: RemotePull['handover']
  /** Der Anfang der Frage des Autopiloten. */
  question: string | undefined
  /** Die Namen der Prüfungen, die fehlschlugen; leer, solange nur bekannt ist, dass die CI rot ist. */
  failed: string[] | undefined
  /** Die Einzelheiten sind noch unterwegs. */
  loading: boolean
  /** Worauf er sonst bei dir wartet. */
  waits: PullWait | undefined
  /** Der Chat, der wartet, lässt sich von hier öffnen. */
  answerable: boolean
}>()
defineEmits<{ more: []; checks: []; answer: [] }>()
const t = useRemoteText()
const looks: Record<PullWait, StateLook> = {
  answer: chatLooks['needs-you'],
  conflict: { tone: 'warning', icon: CircleAlert },
  review: { tone: 'warning', icon: CircleCheck },
  merge: { tone: 'warning', icon: CircleCheck }
}
const autopilot = computed(() => {
  const { handover, question } = props
  if (!handover) return undefined
  const { asks, row } = t.value.pulls
  return { look: pullLooks[handover], text: handover === 'question' ? asks : row.autopilot[handover], about: question }
})
/** Wartet ein Chat, den es hier nicht zu öffnen gibt, steht die Zeile nur zum Lesen da. */
const waiting = computed(() => {
  const { waits, answerable } = props
  if (!waits) return undefined
  return { look: looks[waits], text: t.value.pulls.row.waits[waits], still: waits === 'answer' && !answerable }
})
</script>

<template>
  <div v-if="autopilot || failed || waits" class="-mx-3 mb-2 border-0 border-b border-solid border-default pb-1">
    <PullNote v-if="autopilot" v-bind="autopilot" @click="$emit('more')" />
    <PullNote
      v-if="failed"
      :look="checkLooks.failed"
      :text="failed.length ? t.pulls.failedChecks(failed.length) : t.pulls.ci.failed"
      :about="failed.join(', ') || (loading ? t.loading : t.pulls.notRead)"
      @click="$emit('checks')"
    />
    <PullNote v-if="waiting" v-bind="waiting" @click="waits === 'answer' ? $emit('answer') : $emit('more')" />
  </div>
</template>
