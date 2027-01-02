<script setup lang="ts">
import InboxState from '../inbox/InboxState.vue'
import { computed } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import AgeWord from '../ui/AgeWord.vue'
import RowButton from '../ui/RowButton.vue'
import DirectoryMenu from './DirectoryMenu.vue'
import AgentPortrait from './AgentPortrait.vue'
import type { agentList } from '../../inbox/agent-chats'
defineProps<{ project?: string; people: ReturnType<typeof agentList> }>()
defineEmits<{ pick: [address: string] }>()
const t = useRemoteText()
const words = computed(() => t.value.chats.people)
</script>
<template>
  <div v-for="{ contact, preview, unread } in people" :key="contact.address" class="flex min-w-0 items-center">
    <RowButton :title="contact.name" plain @click="$emit('pick', contact.address)">
      <template #mark
        ><AgentPortrait :address="contact.address" :name="contact.name" :avatar="contact.avatar"
      /></template>
      <span v-if="contact.role" class="truncate">{{ contact.role }}</span>
      <InboxState v-if="preview" :row="preview"><AgeWord :ms="preview.quietMs" /></InboxState>
      <span v-if="unread" class="rounded-full bg-primary px-2 text-xs font-semibold text-inverted"
        >{{ unread }}<span class="sr-only"> {{ words.unread }}</span></span
      >
      <template #note
        ><span
          class="line-clamp-2 text-sm wrap-anywhere"
          :class="preview?.prompt ? 'text-highlighted' : 'text-muted'"
          >{{ preview?.prompt ?? preview?.excerpt ?? words.noHistory }}</span
        ></template
      >
    </RowButton>
    <DirectoryMenu v-if="project" :project="project" :id="contact.address" :name="contact.name" />
  </div>
</template>
