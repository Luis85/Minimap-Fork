<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useInboxDelivery } from '../../stores/inbox-delivery'
import { useInboxStore } from '../../stores/inbox'
const emit = defineEmits<{ open: [threadId: string, messageId: string] }>()
const store = useInboxStore()
const props = defineProps<{ correlationId: string }>()
const delivery = useInboxDelivery()
const t = useMessages()
const words = computed(() => t.value.inbox.delivery)
const rows = computed(() => delivery.snapshot.deliveries.filter((d) => d.correlationId === props.correlationId))

const results = computed(
  () => new Map(store.snapshot.threads.flatMap((thread) => thread.messages.map((m) => [m.id, thread.id] as const)))
)
function openResult(id: string) {
  const thread = results.value.get(id)
  if (thread) emit('open', thread, id)
}
</script>
<template>
  <details class="history">
    <summary>{{ words.chain.title }} · {{ rows.length }}</summary>
    <article v-for="row in rows" :key="row.id">
      <button class="button quiet" data-chain-message @click="emit('open', row.threadId, row.messageId)">
        {{ row.sender }} → {{ row.recipient }}
      </button>
      <div>
        {{ words.status[row.status] }}<template v-if="row.origin"> · {{ words.chain.origin[row.origin] }}</template
        ><template v-if="row.startedAt !== undefined">
          · {{ Math.max(0, Math.round((row.updatedAt - row.startedAt) / 1000)) }} {{ words.chain.seconds }}</template
        >
      </div>
      <div v-if="row.reason">{{ words.reasons[row.reason] }}</div>
      <button v-if="row.resultId && results.has(row.resultId)" class="button quiet" @click="openResult(row.resultId)">
        {{ words.chain.result }}
      </button>
    </article>
  </details>
</template>
<style scoped>
article {
  border-top: 1px solid var(--line);
  margin-top: 6px;
  padding: 6px 0;
  color: var(--muted);
}
article button {
  white-space: normal;
  overflow-wrap: anywhere;
  max-width: 100%;
  height: auto;
}
summary {
  cursor: pointer;
}
</style>
