<script setup lang="ts">
/** Antwort auf die offene Anfrage: ablehnen, eine Frage beantworten oder nach einer Rückfrage einmal erlauben. */
import { computed, ref } from 'vue'
import type { RemoteRequest } from '../../../../shared/remote'
import { useMessages } from '../../composables/use-i18n'
import { useRemoteText } from '../composables/use-remote-text'
import ConfirmDock from './ConfirmDock.vue'
import PhoneComposer from './PhoneComposer.vue'

const props = defineProps<{ request: RemoteRequest; locked: boolean }>()
defineEmits<{ decide: [decision: 'approve' | 'approve-session' | 'deny']; reply: [] }>()
/** Die Antwort auf eine Frage: die gewählte aus der Karte oder der Text von hier. */
const answer = defineModel<string>('answer', { required: true })
const t = useRemoteText()
const messages = useMessages()
const confirming = ref(false)
const asksText = computed(() => props.request.kind === 'question' && !props.request.choices?.length)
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
  </ConfirmDock>
  <div v-else-if="asksText" class="dock">
    <PhoneComposer
      v-model="answer"
      :label="t.reply"
      :placeholder="t.reply"
      :action="t.reply"
      :ready="!!answer.trim()"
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
      v-if="request.kind === 'question'"
      type="button"
      class="button primary"
      :disabled="locked || !answer.trim()"
      @click="$emit('reply')"
    >
      {{ t.reply }}
    </button>
    <button
      v-else-if="request.canApprove"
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
