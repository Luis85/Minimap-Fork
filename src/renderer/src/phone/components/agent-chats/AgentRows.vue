<script setup lang="ts">
import { computed } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import AgeWord from '../ui/AgeWord.vue'
import RowButton from '../ui/RowButton.vue'
import AgentPortrait from './AgentPortrait.vue'
import type { agentList } from '../../inbox/agent-chats'
defineProps<{ people: ReturnType<typeof agentList> }>()
defineEmits<{ pick: [address: string] }>()
const t = useRemoteText()
const words = computed(() => t.value.chats.people)
</script>
<template>
  <RowButton
    v-for="{ contact, preview, unread } in people"
    :key="contact.address"
    :title="contact.name"
    plain
    @click="$emit('pick', contact.address)"
  >
    <template #mark><AgentPortrait :address="contact.address" :name="contact.name" /></template>
    <span v-if="contact.role" class="truncate">{{ contact.role }}</span>
    <AgeWord v-if="preview" :ms="preview.quietMs" />
    <span v-if="unread" class="rounded-full bg-primary px-2 text-xs font-semibold text-inverted">{{ unread }}</span>
    <template #note
      ><span class="line-clamp-2 text-sm wrap-anywhere" :class="preview?.prompt ? 'text-highlighted' : 'text-muted'">{{
        preview?.prompt ?? preview?.excerpt ?? words.fresh
      }}</span></template
    >
  </RowButton>
</template>
