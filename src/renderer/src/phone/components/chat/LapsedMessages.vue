<script setup lang="ts">
/** Deine Nachrichten, die nicht mehr von selbst hinausgehen (remote-control/157): warum, und was du damit tun kannst. */
import UButton from '@nuxt/ui/components/Button.vue'
import { Send, Undo2 } from '@lucide/vue'
import type { RemoteLapsed } from '../../../../../shared/remote'
import { useRemoteText } from '../../composables/use-remote-text'
import ChatMessage from './ChatMessage.vue'

defineProps<{ messages: readonly RemoteLapsed[]; locked: boolean }>()
defineEmits<{ resend: [message: RemoteLapsed]; withdraw: [message: RemoteLapsed] }>()
const t = useRemoteText()
</script>

<template>
  <section :aria-label="t.lapsed.title" data-slot="lapsed">
    <div v-for="message in messages" :key="message.id">
      <ChatMessage
        :text="message.text"
        :images="message.images"
        :files="message.files"
        :mentions="message.mentions"
        waits
      />
      <div class="after">
        <p class="text-xs">
          <span class="text-error">{{ message.why === 'unclear' ? t.lapsed.unclear : t.lapsed.state }}</span>
          <span v-if="message.why !== 'unclear'" class="text-muted">{{ ' ' }}{{ t.lapsed.why[message.why] }}</span>
          <span v-if="message.bare" class="text-muted">{{ ' ' }}{{ t.lapsed.bare }}</span>
        </p>
        <div class="actions">
          <UButton
            :icon="Undo2"
            color="neutral"
            variant="ghost"
            :disabled="locked"
            @click="$emit('withdraw', message)"
            >{{ t.waiting.withdraw }}</UButton
          >
          <UButton
            v-if="!message.bare"
            :icon="Send"
            color="neutral"
            variant="outline"
            :disabled="locked"
            @click="$emit('resend', message)"
            >{{ t.lapsed.resend }}</UButton
          >
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
section {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

/* Die Zeile der Nachricht ragt 20 px in die Lücke unter ihr. */
.after {
  display: grid;
  gap: 4px;
  justify-items: end;
  margin-top: 20px;
}

.after p {
  margin: 0;
  text-align: right;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}
</style>
