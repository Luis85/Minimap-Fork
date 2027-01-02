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
      >
        <template #state>
          <p class="why text-xs">
            <span class="text-error">{{ message.why === 'unclear' ? t.lapsed.unclear : t.lapsed.state }}</span>
            <span v-if="message.why !== 'unclear'" class="text-muted">{{ ' ' }}{{ t.lapsed.why[message.why] }}</span>
            <span v-if="message.bare" class="text-muted">{{ ' ' }}{{ t.lapsed.bare }}</span>
          </p>
          <UButton
            class="min-w-11 justify-center px-2 text-xs text-muted"
            :icon="Undo2"
            color="neutral"
            variant="ghost"
            :ui="{ leadingIcon: 'size-4' }"
            :disabled="locked"
            @click="$emit('withdraw', message)"
            >{{ t.waiting.withdraw }}</UButton
          >
          <UButton
            v-if="!message.bare"
            class="min-w-11 justify-center px-2 text-xs"
            :icon="Send"
            color="neutral"
            variant="ghost"
            :ui="{ leadingIcon: 'size-4' }"
            :disabled="locked"
            @click="$emit('resend', message)"
            >{{ t.lapsed.resend }}</UButton
          >
        </template>
      </ChatMessage>
    </div>
  </section>
</template>

<style scoped>
section {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

/* Eine eigene Zeile über den Knöpfen; rechts endet sie an der Blase, über die die Knopfzeile hinausragt. */
.why {
  flex-basis: 100%;
  margin: 6px 14px 0 0;
  text-align: right;
}
</style>
