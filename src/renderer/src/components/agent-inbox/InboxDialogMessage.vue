<script setup lang="ts">
import type { InboxMessage } from '../../../../shared/agent-inbox/model'
import { useMessages } from '../../composables/use-i18n'
import { useInboxLink } from '../../composables/use-inbox-references'
import InboxMessageBody from './InboxMessageBody.vue'

const props = defineProps<{ message: InboxMessage; expanded?: boolean }>()
const emit = defineEmits<{ jump: [id: string] }>()
const t = useMessages()
const { follow, linkFailed } = useInboxLink(() => props.message.references, {
  threadId: () => props.message.threadId,
  to: (id) => emit('jump', id)
})
</script>

<template>
  <InboxMessageBody :message="message" :expanded="expanded" @follow="follow" />
  <p v-if="linkFailed" role="status">{{ t.inbox.chatWrites.lost }}</p>
</template>

<style scoped>
[role='status'] {
  position: sticky;
  bottom: 0;
  margin: 0;
  padding-block: 6px;
  color: var(--text);
  background: var(--base);
}
</style>
