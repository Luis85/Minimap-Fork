<script setup lang="ts">
import { computed, ref } from 'vue'
import { currentChainId } from '../../agent-inbox/delivery-state'
import type { InboxThread } from '../../agent-inbox/threads'
import { useMessages } from '../../composables/use-i18n'
import { useInboxDelivery } from '../../stores/inbox-delivery'

import {
  chainIncrements as additions,
  chainMaximum as maximum,
  type ManageChain
} from '../../../../shared/agent-inbox/delivery'
import { useInboxStore } from '../../stores/inbox'
import { useDialogsStore } from '../../stores/dialogs'
const emit = defineEmits<{ open: [threadId: string, messageId: string] }>()
const dialogs = useDialogsStore()
const store = useInboxStore()
const props = defineProps<{ thread: InboxThread }>()
const delivery = useInboxDelivery()
const t = useMessages()
const words = computed(() => t.value.inbox.delivery)
const ids = computed(() => new Set((delivery.byThread.get(props.thread.id) ?? []).map((d) => d.correlationId)))
const chains = computed(() => delivery.snapshot.chains?.filter((c) => ids.value.has(c.correlationId)) ?? [])
const selection = ref<string>()
const current = computed(
  () =>
    chains.value.find((c) => c.correlationId === selection.value) ??
    chains.value.find((c) => c.correlationId === currentChainId(props.thread)) ??
    chains.value.at(-1)
)
const selected = computed({
  get: () => current.value?.correlationId,
  set: (id: string | undefined) => {
    selection.value = id
  }
})
const limits = computed(() => current.value?.limits ?? delivery.snapshot.settings)
const rows = computed(() =>
  delivery.snapshot.deliveries.filter((d) => d.correlationId === current.value?.correlationId)
)
const resultIds = computed(() => new Set(store.snapshot.threads.flatMap((thread) => thread.messages.map((m) => m.id))))
const near = (count: number, max: number) =>
  max > 0 && count > 0 && count < max && count >= Math.min(max - 1, Math.ceil(max * 0.8))
const warning = computed(() => {
  const c = current.value
  const l = limits.value
  return (
    c &&
    !c.ended &&
    (near(c.activations, l.activations) || near(c.delegations, l.delegations) || near(c.minutes, l.chainMinutes))
  )
})
const busy = ref(false)
const failed = ref(false)
async function change(command: ManageChain) {
  if (busy.value) return
  if (
    command.action === 'end' &&
    !(await dialogs.confirm({
      title: words.value.chain.end,
      body: words.value.chain.endDetail,
      action: words.value.chain.end,
      name: 'inbox-chain-end'
    }))
  )
    return
  busy.value = true
  failed.value = 'reason' in (await delivery.manage(command))
  busy.value = false
}
const open = computed(
  () =>
    (delivery.byThread.get(props.thread.id) ?? []).filter(({ status }) =>
      ['queued', 'awaiting_approval', 'running', 'blocked'].includes(status)
    ).length
)
</script>

<template>
  <dl>
    <dt>{{ t.inbox.delivery.chain.openDeliveries }}</dt>
    <dd>{{ open }}</dd>
  </dl>
  <select v-if="chains.length > 1" v-model="selected" :aria-label="words.chain.title">
    <option v-for="chain in chains" :key="chain.correlationId" :value="chain.correlationId">
      {{
        thread.messages.find((m) => m.correlationId === chain.correlationId)?.body.slice(0, 40) ?? chain.correlationId
      }}
    </option>
  </select>
  <h3 class="inbox-detail-heading">{{ t.inbox.delivery.chain.limits }}</h3>
  <dl>
    <dt>{{ t.inbox.delivery.chain.activations }}</dt>
    <dd :class="{ reached: current && current.activations >= limits.activations }">
      {{ t.inbox.delivery.chain.usage(current?.activations ?? 0, limits.activations) }}
    </dd>
    <dt>{{ t.inbox.delivery.chain.delegations }}</dt>
    <dd :class="{ reached: current && limits.delegations > 0 && current.delegations >= limits.delegations }">
      {{ t.inbox.delivery.chain.usage(current?.delegations ?? 0, limits.delegations) }}
    </dd>
    <dt>{{ t.inbox.delivery.chain.duration }}</dt>
    <dd :class="{ reached: current && current.minutes >= limits.chainMinutes }">
      {{ t.inbox.delivery.chain.minutes(current?.minutes ?? 0, limits.chainMinutes) }}
    </dd>
  </dl>
  <template v-if="current">
    <p v-if="warning" role="status" class="warning">{{ words.chain.early }}</p>
    <p v-if="current.ended">{{ words.chain.ended }}</p>
    <template v-else>
      <div class="chain-actions">
        <button
          class="button"
          data-chain-pause
          :disabled="busy"
          @click="change({ action: current.paused ? 'resume' : 'pause', correlationId: current.correlationId })"
        >
          {{ current.paused ? words.chain.resume : words.chain.pause }}
        </button>
        <button
          class="button quiet"
          :disabled="busy"
          @click="change({ action: 'end', correlationId: current.correlationId })"
        >
          {{ words.chain.end }}
        </button>
      </div>
      <details>
        <summary>{{ words.chain.extend }}</summary>
        <button
          v-for="(step, limit) in additions"
          :key="limit"
          class="button quiet increase"
          :disabled="busy || limits[limit] >= maximum[limit]"
          @click="change({ action: 'extend', correlationId: current.correlationId, limit, expected: limits[limit] })"
        >
          {{ words.settings.fields[limit] }}
          <span>{{ limits[limit] }} → {{ Math.min(maximum[limit], limits[limit] + step) }}</span>
        </button>
      </details>
    </template>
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
        <button
          v-if="row.resultId && resultIds.has(row.resultId)"
          class="button quiet"
          @click="emit('open', row.threadId, row.resultId)"
        >
          {{ words.chain.result }}
        </button>
      </article>
    </details>
    <p v-if="failed" role="alert">{{ words.commandFailed }}</p>
  </template>
</template>

<style scoped>
.chain-actions,
.increase {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.chain-actions,
details,
select {
  margin-top: 10px;
}
.increase,
select {
  width: 100%;
  max-width: 100%;
}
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
.warning {
  color: var(--red);
}
summary {
  cursor: pointer;
}

dl {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  margin: 2px 0 0;
  gap: 2px 8px;
}

dd {
  margin: 0;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.reached {
  color: var(--red);
}
</style>
