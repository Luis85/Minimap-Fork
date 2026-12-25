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
    <button
      v-if="request.canApprove"
      type="button"
      class="button primary"
      :disabled="locked"
      @click="guarded(() => $emit('decide', 'approve'))"
    >
      {{ t.approve }}
    </button>
    <div v-if="request.canApprove && (request.forSession || allowable)" class="wider">
      <button
        v-if="request.forSession"
        type="button"
        class="button quiet"
        :disabled="locked"
        @click="guarded(() => $emit('decide', 'approve-session'))"
      >
        {{ messages.nativeDecision.session }}
      </button>
      <button
        v-if="allowable"
        type="button"
        class="button quiet"
        :disabled="locked"
        @click="guarded(() => (confirming = true))"
      >
        {{ messages.nativeDecision.all }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.deny {
  margin-right: auto;
}

/* Was mehr erlaubt als diese eine Aktion, steht leiser und für sich. */
.wider {
  display: flex;
  flex: 1 1 100%;
  flex-wrap: wrap;
  justify-content: space-between;
}

@media (min-width: 640px) {
  .wider {
    flex: 0 1 auto;
  }
}
</style>
