<script setup lang="ts">
/** Hängt ein Gespräch an einen Agenten seines Projekts (remote-control/535): Ein Tipp genügt. */
import { computed, shallowRef } from 'vue'
import type { InboxContact } from '../../../../../shared/inbox-view'
import type { NotAssigned } from '../../api/session-agents'
import { useConnection } from '../../composables/use-connection'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { contactLabel } from '../../inbox/agent-chats'
import type { ChatTree } from '../../sessions/tree'
import AgentPortrait from '../agent-chats/AgentPortrait.vue'
import BottomSheet from '../frame/BottomSheet.vue'
import RowButton from '../ui/RowButton.vue'

const props = defineProps<{ tree: ChatTree }>()
/** `done`: Es gehört jetzt zu diesem Agenten. */
const emit = defineEmits<{ close: []; done: [agent: string] }>()
const { owners } = usePhone()
const { underway } = owners
const { online } = useConnection()
const t = useRemoteText()
const problem = shallowRef<NotAssigned>()
const contacts = computed(() => owners.projectOf(props.tree.root)?.contacts ?? [])

async function pick(contact: InboxContact): Promise<void> {
  problem.value = await owners.assign([props.tree], contact.address)
  if (!problem.value) emit('done', contactLabel(contact, contacts.value))
}
</script>

<template>
  <BottomSheet :title="t.owners.attach" :note="tree.root.title" @close="$emit('close')">
    <p v-if="problem" class="m-0 px-4 py-1 text-error" role="alert">{{ t.owners.reason[problem] }}</p>
    <div class="px-1 pb-2">
      <RowButton
        v-for="contact in contacts"
        :key="contact.address"
        :title="contactLabel(contact, contacts)"
        plain
        :disabled="underway || !online"
        @click="pick(contact)"
      >
        <template #mark
          ><AgentPortrait :address="contact.address" :name="contact.name" :avatar="contact.avatar" small
        /></template>
        <span v-if="contact.role" class="truncate">{{ contact.role }}</span>
      </RowButton>
      <p v-if="!contacts.length" class="m-0 px-3 py-2.5 text-muted">{{ t.owners.noAgents }}</p>
    </div>
  </BottomSheet>
</template>
