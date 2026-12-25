<script setup lang="ts">
/**
 * Antwort auf die offene Anfrage: ablehnen, einmal, für die Session oder alles erlauben, eine Frage beantworten.
 * Nur „Alles erlauben“ fragt nach. Weil die Knöpfe von selbst erscheinen, gilt der erste Augenblick nicht (`useTapGuard`).
 */
import { ref } from 'vue'
import type { RemoteRequest } from '../../../../shared/remote'
import { useMessages } from '../../composables/use-i18n'
import { useRemoteText } from '../composables/use-remote-text'
import { useTapGuard } from '../composables/use-tap-guard'
import ApproveButton from './ApproveButton.vue'
import ConfirmDock from './ConfirmDock.vue'
import PhoneComposer from './PhoneComposer.vue'

defineProps<{
  request: RemoteRequest
  locked: boolean
  /** Ob eine Antwort dasteht, gewählt, geschrieben oder beides. */
  answered: boolean
  /** Ob sich hier alles Weitere erlauben lässt. */
  allowable: boolean
}>()
defineEmits<{ decide: [decision: 'approve' | 'approve-session' | 'deny']; 'allow-all': []; reply: [] }>()
/** Die eigene Antwort auf eine Frage oder was zur gewählten noch zu sagen ist. */
const answer = defineModel<string>('answer', { required: true })
const t = useRemoteText()
const messages = useMessages()
const confirming = ref(false)
const guarded = useTapGuard()
</script>

<template>
  <ConfirmDock
    v-if="confirming"
    :question="t.confirmAll"
    :action="messages.nativeDecision.all"
    :locked="locked"
    @confirm="$emit('allow-all')"
    @cancel="confirming = false"
  />
  <div v-else-if="request.kind === 'question'" class="dock">
    <PhoneComposer
      v-model="answer"
      :label="t.ownAnswer"
      :placeholder="t.ownAnswer"
      :action="t.reply"
      labelled
      :ready="answered"
      :locked="locked"
      @send="guarded(() => $emit('reply'))"
    >
      <template #options>
        <button
          type="button"
          class="button quiet deny"
          :disabled="locked"
          @click="guarded(() => $emit('decide', 'deny'))"
        >
          {{ t.deny }}
        </button>
      </template>
    </PhoneComposer>
  </div>
  <div v-else class="dock choice">
    <button type="button" class="button" :disabled="locked" @click="guarded(() => $emit('decide', 'deny'))">
      {{ t.deny }}
    </button>
    <ApproveButton
      v-if="request.canApprove"
      :locked="locked"
      :for-session="!!request.forSession"
      :allowable="allowable"
      @approve="guarded(() => $emit('decide', 'approve'))"
      @approve-session="guarded(() => $emit('decide', 'approve-session'))"
      @allow-all="guarded(() => (confirming = true))"
    />
  </div>
</template>

<style scoped>
.dock .actions .button.deny {
  margin-right: auto;
  font-size: var(--text-m);
}

/* „Ablehnen“ bleibt schmaler; beide stehen auch bei 320 px in einer Zeile. */
.split-button {
  flex: 2;
}
</style>
