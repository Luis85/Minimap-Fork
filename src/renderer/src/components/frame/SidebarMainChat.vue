<script setup lang="ts">
/** „Chat“ fest über den Sessions (remote-control/43): der Hauptchat des Projekts mit seinem Status, auch bevor es ihn gibt. */
import { computed } from 'vue'
import { useMainChat } from '../../composables/use-main-chat'
import { useMessages } from '../../composables/use-i18n'
import { sessionStatusWord, statusClass } from '../../sessions/status'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{ currentId?: string | undefined }>()
const t = useMessages()
const { main, open, opening } = useMainChat()
/** Er geht immer weiter: Beendet ist er nur, bis man ihn öffnet, und das braucht kein Wort. */
const status = computed(() => (main.value?.status === 'ended' ? undefined : main.value?.status))
const current = computed(() => !!main.value && main.value.id === props.currentId)
</script>

<template>
  <button
    type="button"
    class="main-chat"
    :aria-current="current || undefined"
    :aria-busy="opening || undefined"
    @click="open"
  >
    <AppIcon name="chat" /><span class="name">{{ t.sidebar.mainChat.name }}</span>
    <span v-if="status" class="status-label" :class="statusClass(status)"
      ><span class="status-dot" /><span class="status-word">{{ sessionStatusWord(status) }}</span></span
    >
  </button>
</template>

<style scoped>
.main-chat {
  display: flex;
  flex: none;
  gap: 8px;
  align-items: center;
  width: 100%;
  height: 40px;
  margin-top: 4px;
  padding: 0 16px;
  color: inherit;
  font: inherit;
  font-weight: 600;
  text-align: left;
  background: transparent;
  border: 0;
  border-top: 1px solid var(--line);
  cursor: pointer;
}

.main-chat:hover {
  background: var(--hover);
}

.main-chat[aria-current] {
  background: var(--selected);
}

.main-chat:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.main-chat :deep(.ui-icon) {
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--muted);
}

.name {
  flex: 1;
  min-width: 0;
}
</style>
