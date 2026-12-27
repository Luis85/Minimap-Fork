<script setup lang="ts">
/** Was Agenten in dieser Unterhaltung noch zu tun haben und was sich damit tun lässt. */
import UButton from '@nuxt/ui/components/Button.vue'
import type { InboxOrder } from '../../../../../shared/inbox-view'
import { useRemoteText } from '../../composables/use-remote-text'
import { chatLooks, pullLooks, type StateLook } from '../../state-looks'
import StateWord from '../ui/StateWord.vue'

defineProps<{ orders: InboxOrder[]; allowed: boolean; locked: boolean }>()
defineEmits<{ act: [order: InboxOrder, action: InboxOrder['actions'][number]] }>()
const t = useRemoteText()
const look = (state: InboxOrder['state']): StateLook => {
  if (state === 'running') return chatLooks.running
  return state === 'queued' ? pullLooks.queued : chatLooks['needs-you']
}
</script>

<template>
  <section class="rounded-xl border border-default px-4 py-3">
    <h2 class="m-0 text-base font-semibold text-highlighted">{{ t.inbox.orders }}</h2>
    <ul class="m-0 list-none divide-y divide-default p-0">
      <li v-for="order in orders" :key="order.id" class="grid gap-2 py-2">
        <span class="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm wrap-anywhere">
          <b class="font-semibold">{{ order.agent }}</b>
          <StateWord :look="look(order.state)" :text="t.inbox.state[order.state]" />
          <span v-if="order.elsewhere" class="text-muted">{{ t.inbox.elsewhere }}</span>
        </span>
        <span v-if="allowed && order.actions.length" class="flex flex-wrap gap-2">
          <UButton
            v-for="action in order.actions"
            :key="action"
            color="neutral"
            variant="outline"
            :aria-label="t.inbox.actionFor(t.inbox.action[action], order.agent)"
            :disabled="locked"
            @click="$emit('act', order, action)"
            >{{ t.inbox.action[action] }}</UButton
          >
        </span>
      </li>
    </ul>
  </section>
</template>
