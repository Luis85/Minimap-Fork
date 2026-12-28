<script setup lang="ts">
// Der aktuelle Stand des Composers (composer/04): nichts nachgebaut. Je Zustand zeigt der Clickdummy die echte
// NativeChat einer eigenen Session aus den Beispieldaten oder die echte InboxView mit gewähltem Chat.
import { computed, type Component } from 'vue'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import type { SessionId } from '@src/shared/brands'
import { useClickdummy } from '@clickdummy/kit'
import { sessionIds } from './native-daten'
import { inboxState, titles } from './zustaende'

// Der Ort „Inbox“ gehört zu dieser Erweiterung; ohne sie fehlt er.
const InboxChat = import.meta.glob<Component>('./inbox/Chat.vue', { eager: true, import: 'default' })['./inbox/Chat.vue']

const { state, isOn } = useClickdummy()
const sessionId = computed(() => (sessionIds[state.value] ?? sessionIds['antwort']) as SessionId)
const title = computed(() => titles[state.value] ?? '')
</script>

<template>
  <main class="composer-dummy" :class="{ narrow: isOn('seitenleiste') }">
    <component :is="InboxChat" v-if="InboxChat && state === inboxState" />
    <NativeChat v-else :key="state" :session-id="sessionId" :title="title" cwd="/nordlicht" />
  </main>
</template>

<style scoped>
.composer-dummy {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  min-width: 0;
}
.composer-dummy.narrow {
  width: 380px;
  border-right: 1px solid var(--border);
}
</style>
