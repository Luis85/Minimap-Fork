<script setup lang="ts">
/** Das Ziel ändert sich erst mit einer Wahl. Bestehende Entwürfe behalten ihre Zuordnung. */
import { computed, nextTick, ref } from 'vue'
import { projectName, s } from '../store'
import { chatWord } from './words'
import BottomSheet from './BottomSheet.vue'
import RowButton from './RowButton.vue'
import StateWord from './StateWord.vue'

defineProps<{ label: string; compact?: boolean }>()
const open = ref(false)
const choices = computed(() =>
  s.chats.filter(
    (chat) =>
      !chat.archived &&
      !chat.readOnly &&
      !chat.terminal &&
      chat.status !== 'ended' &&
      s.projects.some((p) => p.id === chat.project && p.open)
  )
)
async function choose(id: string) {
  open.value = false
  s.target = id
  await nextTick()
  document.querySelector<HTMLElement>('#phone .remote.dock textarea')?.focus()
}
</script>
<template>
  <UButton
    type="button"
    class="min-w-0"
    :class="compact ? 'session-choice' : 'self-start'"
    :square="compact"
    :icon="compact ? 'i-lucide-messages-square' : undefined"
    :title="label + ' · Session wählen'"
    variant="ghost"
    color="neutral"
    size="sm"
    :trailing-icon="compact ? undefined : 'i-lucide-chevron-down'"
    :aria-label="label + ' · Session wählen'"
    aria-haspopup="dialog"
    @click="open = true"
    ><span v-if="!compact">{{ label }}</span></UButton
  >
  <Teleport to="body">
    <BottomSheet
      title="Session wählen"
      v-model:open="open"
      description="Die Eingabe bleibt auf allen Seiten mit diesem Chat verbunden. Dein bisheriger Text bleibt am alten Ort."
    >
      <RowButton v-for="chat of choices" :key="chat.id" :title="chat.title" @click="choose(chat.id)">
        {{ projectName(chat.project) }} <StateWord :word="chatWord(chat)" quiet />
      </RowButton>
      <p v-if="!choices.length" class="py-2 text-muted">Kein Chat kann Nachrichten empfangen. Beginne einen neuen Chat.</p>
    </BottomSheet>
  </Teleport>
</template>
