<script setup lang="ts">
import { computed } from 'vue'
import type { ChatNotice } from '../../../../shared/sessions/chat-notices'
import { useSessionsStore } from '../../stores/sessions'
import { useMessages } from '../../composables/use-i18n'

const sessions = useSessionsStore()
const t = useMessages()
const explanation = computed(() => {
  const words = t.value.nativeChat.nativeManagement
  if (sessions.nativeFailure === 'corrupt') return words.corrupt
  if (sessions.nativeFailure === 'unsupported-version') return words.newer
  return words.unreadable
})
function text({ name, reason }: ChatNotice): string {
  const words = t.value.nativeChat.notices
  return words[reason](name === undefined ? words.unnamed : words.named(name))
}
</script>
<template>
  <div v-if="sessions.nativeFailure" role="alert" class="notice">
    {{ explanation }}
    <button class="button" type="button" :disabled="sessions.retrying" @click="sessions.retryNative">
      {{ t.sessionDialogs.newSession.native.retry }}
    </button>
  </div>
  <div v-for="(notice, index) in sessions.chatNotices" :key="index" role="status" class="notice">
    {{ text(notice) }}
    <button
      v-if="notice.reason === 'unsure'"
      class="button"
      type="button"
      :disabled="sessions.adopting"
      @click="sessions.adoptChats"
    >
      {{ t.nativeChat.notices.adopt }}
    </button>
  </div>
</template>
