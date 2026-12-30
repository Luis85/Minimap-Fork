<script setup lang="ts">
/**
 * Antwort auf die offene Anfrage: eine Freigabe (`ApprovalBox.vue`) oder die Antwort auf eine Frage, die im Verlauf
 * steht. Nur „Alles erlauben“ fragt nach. Weil die Knöpfe von selbst erscheinen, gilt der erste Augenblick nicht (`useTapGuard`).
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref } from 'vue'
import type { RemoteRequest } from '../../../../../shared/remote'
import { lastingAsk } from '../../../../../shared/sessions/native-grants'
import { useMessages } from '../../../composables/use-i18n'
import { usePressed } from '../../composables/use-asked'
import { useRemoteText } from '../../composables/use-remote-text'
import { useTapGuard } from '../../composables/use-tap-guard'
import ApprovalBox from './ApprovalBox.vue'
import ConfirmDock from './ConfirmDock.vue'
import ComposerDock from '../composer/ComposerDock.vue'

const props = defineProps<{
  request: RemoteRequest
  /** Eine Antwort ist unterwegs. */
  locked: boolean
  /** So viele Anfragen warten dahinter. */
  more: number
  /** Wie lange sie beim Erscheinen noch keinen Tipper annimmt. */
  guard: () => number
  /** Ob eine Antwort dasteht, gewählt, geschrieben oder beides. */
  answered: boolean
  /** Ob sich hier alles Weitere erlauben lässt. */
  allowable: boolean
  /** Ob sich der Lauf anhalten lässt, statt nur diese Anfrage abzulehnen. */
  interruptible: boolean
}>()
const emit = defineEmits<{
  decide: [decision: 'approve' | 'approve-session' | 'deny']
  'allow-all': []
  interrupt: []
  reply: []
}>()
/** Die eigene Antwort auf eine Frage oder was zur gewählten noch zu sagen ist. */
const answer = defineModel<string>('answer', { required: true })
const t = useRemoteText()
const messages = useMessages()
const confirming = ref(false)
const waiting = useTapGuard(undefined, () => props.guard())
const pressed = usePressed<'deny' | 'approve' | 'approve-session' | 'all'>(() => props.locked)
const inert = computed(() => props.locked || waiting.value)

function decide(decision: 'approve' | 'approve-session' | 'deny'): void {
  pressed.value = decision
  emit('decide', decision)
}
/** Die Karte zeigt danach, dass es unterwegs ist. */
function allowAll(): void {
  confirming.value = false
  pressed.value = 'all'
  emit('allow-all')
}
function answerWith(chosen: 'approve' | 'approve-session' | 'all' | 'deny' | 'halt'): void {
  if (chosen === 'all') confirming.value = true
  else if (chosen === 'halt') emit('interrupt')
  else decide(chosen)
}
</script>

<template>
  <ConfirmDock
    v-if="confirming"
    :question="t.confirmAll"
    :action="messages.nativeDecision.all"
    :locked="locked"
    @confirm="allowAll"
    @cancel="confirming = false"
  />
  <ComposerDock
    v-else-if="request.kind === 'question'"
    v-model="answer"
    at="question"
    :ready="answered && !waiting"
    :locked="locked"
    @send="$emit('reply')"
  >
    <template #deny>
      <UButton
        class="deny"
        color="neutral"
        variant="ghost"
        :disabled="inert"
        :aria-busy="pressed === 'deny'"
        @click="decide('deny')"
      >
        {{ t.deny }}
      </UButton>
    </template>
  </ComposerDock>
  <ApprovalBox
    v-else
    :request="request"
    :inert="inert"
    :pressed="pressed"
    :more="more"
    :allowable="allowable && !lastingAsk(request.kind)"
    :interruptible="interruptible"
    @answer="answerWith"
  />
</template>

<style scoped>
.deny {
  margin-right: auto;
}
</style>
