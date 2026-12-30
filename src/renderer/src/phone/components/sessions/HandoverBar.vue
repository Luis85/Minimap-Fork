<script setup lang="ts">
/** Unter dem Entwurf einer Idee mit Draft-PR: was noch fehlt, die Übergabe an den Autopiloten und ihr Stand. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import type { RemoteDraft } from '../../../../../shared/remote/draft'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { useConnection } from '../../composables/use-connection'
import { useHandover } from '../../composables/use-handover'
import { useRemoteText } from '../../composables/use-remote-text'
import HandoverState from '../ui/HandoverState.vue'
import ScreenBar from '../frame/ScreenBar.vue'

const props = defineProps<{
  draft: RemoteDraft
  /** Sein Pull Request; fehlt, bis das Backlog ihn kennt. */
  pull: RemotePull | undefined
  /** Der Agent arbeitet oder fragt gerade. */
  busy: boolean
  /** Der nächste Schritt; steht schon eine Nachricht da, ist es das Senden. */
  main: boolean
  changed: () => Promise<void>
}>()
defineEmits<{ device: [] }>()
const t = useRemoteText()
const { online, device } = useConnection()
const { running, problem, hand } = useHandover(() => props.changed())
const allowed = computed(() => device.value.start)
const locked = computed(() => running.value || !online.value)
const open = computed(() => props.draft.open.length)
/** Der Pull Request, solange ihn der Autopilot hat. */
const handed = computed(() => props.pull?.handover && { id: props.pull.id, state: props.pull.handover })
/** Der Pull Request, wenn er sich übergeben lässt. */
const ready = computed(() => (!open.value && props.pull?.ready ? props.pull : undefined))
const offer = computed(() => (allowed.value ? t.value.autopilot.tickets(props.draft.tickets.length) : t.value.noRight))
const look = computed(() =>
  props.main ? ({ color: 'primary', variant: 'solid' } as const) : ({ color: 'neutral', variant: 'outline' } as const)
)
const shown = computed(() => !!handed.value || !!open.value || !!ready.value || !!problem.value)
</script>

<template>
  <ScreenBar v-if="shown">
    <span v-if="problem" class="problem" role="alert">{{ t.autopilot.problem[problem] }}</span>
    <HandoverState
      v-if="handed"
      :state="handed.state"
      :allowed="allowed"
      :locked="locked"
      @back="hand(handed.id, 'take-back')"
      @resume="hand(handed.id, 'resume')"
    />
    <span v-else-if="open">{{ t.autopilot.unanswered(open) }}</span>
    <template v-else-if="ready">
      <span>{{ offer }}</span>
      <UButton v-if="!allowed" color="neutral" variant="outline" @click="$emit('device')">{{ t.toDevice }}</UButton>
      <UButton v-else v-bind="look" :disabled="locked || busy" @click="hand(ready.id, 'give')">
        {{ t.autopilot.give }}
      </UButton>
    </template>
  </ScreenBar>
</template>
