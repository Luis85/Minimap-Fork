<script setup lang="ts">
/** Antwort auf die offene Anfrage: ablehnen, eine Frage beantworten oder nach einer Rückfrage einmal erlauben. */
import { ref } from 'vue'
import type { RemoteRequest } from '../../../../shared/remote'
import { useMessages } from '../../composables/use-i18n'
import { useRemoteText } from '../composables/use-remote-text'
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
</script>

<template>
  <ConfirmDock
    v-if="confirming"
    :question="t.confirm"
    :action="t.approve"
    :locked="locked"
    @confirm="$emit('decide', 'approve')"
    @cancel="confirming = false"
  >
    <button
      v-if="request.forSession"
      type="button"
      class="button"
      :disabled="locked"
      @click="$emit('decide', 'approve-session')"
    >
      {{ messages.nativeDecision.session }}
    </button>
    <button v-if="allowable" type="button" class="button" :disabled="locked" @click="$emit('allow-all')">
      {{ messages.nativeDecision.all }}
    </button>
  </ConfirmDock>
  <div v-else-if="request.kind === 'question'" class="dock">
    <PhoneComposer
      v-model="answer"
      :label="t.ownAnswer"
      :placeholder="t.ownAnswer"
      :action="t.reply"
      :ready="answered"
      :locked="locked"
      @send="$emit('reply')"
    >
      <template #options>
        <button type="button" class="button quiet deny" :disabled="locked" @click="$emit('decide', 'deny')">
          {{ t.deny }}
        </button>
      </template>
    </PhoneComposer>
  </div>
  <div v-else class="dock choice">
    <button type="button" class="button" :disabled="locked" @click="$emit('decide', 'deny')">{{ t.deny }}</button>
    <button
      v-if="request.canApprove"
      type="button"
      class="button primary"
      :disabled="locked"
      @click="confirming = true"
    >
      {{ t.approve }}
    </button>
  </div>
</template>

<style scoped>
.deny {
  margin-right: auto;
}
</style>
