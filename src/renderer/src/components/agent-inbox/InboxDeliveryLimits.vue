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
import InboxChainHistory from './InboxChainHistory.vue'
import { useDialogsStore } from '../../stores/dialogs'
const emit = defineEmits<{ open: [threadId: string, messageId: string] }>()
const dialogs = useDialogsStore()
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

const choices = computed(() =>
  chains.value.map(({ correlationId }) => ({
    correlationId,
    label: props.thread.messages.find((m) => m.correlationId === correlationId)?.body.slice(0, 40) ?? correlationId
  }))
)
const usage = computed(() => {
  const chain = words.value.chain
  const { activations = 0, delegations = 0, minutes = 0 } = current.value ?? {}
  const max = limits.value
  return [
    {
      label: chain.activations,
      reached: activations >= max.activations,
      value: chain.usage(activations, max.activations)
    },
    {
      label: chain.delegations,
      reached: max.delegations > 0 && delegations >= max.delegations,
      value: chain.usage(delegations, max.delegations)
    },
    { label: chain.duration, reached: minutes >= max.chainMinutes, value: chain.minutes(minutes, max.chainMinutes) }
  ]
})
const pauseLabel = computed(() => (current.value?.paused ? words.value.chain.resume : words.value.chain.pause))
function togglePause() {
  const chain = current.value
  if (chain) void change({ action: chain.paused ? 'resume' : 'pause', correlationId: chain.correlationId })
}
function openMessage(thread: string, message: string) {
  emit('open', thread, message)
}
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
function canExtend(limit: keyof typeof additions) {
  return !busy.value && limits.value[limit] < maximum[limit]
}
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
    <option v-for="chain in choices" :key="chain.correlationId" :value="chain.correlationId">{{ chain.label }}</option>
  </select>
  <h3 class="inbox-detail-heading">{{ t.inbox.delivery.chain.limits }}</h3>
  <dl>
    <template v-for="item in usage" :key="item.label">
      <dt>{{ item.label }}</dt>
      <dd :class="{ reached: item.reached }">{{ item.value }}</dd>
    </template>
  </dl>
  <template v-if="current">
    <p v-if="warning" role="status" class="warning">{{ words.chain.early }}</p>
    <p v-if="current.ended">{{ words.chain.ended }}</p>
    <template v-else>
      <div class="chain-actions">
        <button class="button" data-chain-pause :disabled="busy" @click="togglePause">{{ pauseLabel }}</button>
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
          :disabled="!canExtend(limit)"
          @click="change({ action: 'extend', correlationId: current.correlationId, limit, expected: limits[limit] })"
        >
          {{ words.settings.fields[limit] }}
          <span>{{ limits[limit] }} → {{ Math.min(maximum[limit], limits[limit] + step) }}</span>
        </button>
      </details>
    </template>

    <InboxChainHistory :correlation-id="current.correlationId" @open="openMessage" />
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
